import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import request from "supertest";
import { MongoMemoryServer } from "mongodb-memory-server";
import app from "../src/app.js";
import { User } from "../src/models/User.js";

let mongo;
const password = "correct-horse-7";

async function register(name = "Alex Morgan", email = "alex@example.com") {
  const response = await request(app).post("/api/auth/register").send({ name, email, password });
  return { response, token: response.body.data?.token, user: response.body.data?.user };
}

async function createWorkspace(token, name = "Product team") {
  const response = await request(app).post("/api/workspaces").set("Authorization", `Bearer ${token}`).send({ name, description: "Shared product context" });
  return response.body.data;
}

function auth(token) {
  return { Authorization: `Bearer ${token}` };
}

beforeAll(async () => {
  process.env.JWT_SECRET = "test-secret-with-enough-length-for-signing";
  process.env.JWT_EXPIRES_IN = "1h";
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

beforeEach(async () => {
  delete process.env.GEMINI_API_KEY;
  vi.restoreAllMocks();
  await Promise.all(Object.values(mongoose.connection.collections).map((collection) => collection.deleteMany({})));
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe("authentication", () => {
  it("registers a user, hashes their password, and accepts valid login credentials", async () => {
    const { response, token } = await register();
    expect(response.status).toBe(201);
    expect(token).toBeTruthy();
    const storedUser = await User.findOne({ email: "alex@example.com" }).select("+passwordHash");
    expect(storedUser.passwordHash).not.toBe(password);

    const login = await request(app).post("/api/auth/login").send({ email: "ALEX@example.com", password });
    expect(login.status).toBe(200);
    expect(login.body.data.user.email).toBe("alex@example.com");
  });

  it("rejects missing fields, duplicate email, and invalid credentials", async () => {
    expect((await request(app).post("/api/auth/register").send({ email: "broken@example.com" })).status).toBe(400);
    expect((await register()).response.status).toBe(201);
    expect((await register("Alex Morgan", "alex@example.com")).response.status).toBe(409);
    const invalidLogin = await request(app).post("/api/auth/login").send({ email: "alex@example.com", password: "wrong-password" });
    expect(invalidLogin.status).toBe(401);
  });

  it("protects routes and rejects expired access tokens", async () => {
    const { user } = await register();
    expect((await request(app).get("/api/workspaces")).status).toBe(401);
    expect((await request(app).get("/api/workspaces").set(auth("not-a-valid-jwt"))).status).toBe(401);
    const expiredToken = jwt.sign({ sub: user.id }, process.env.JWT_SECRET, { expiresIn: -1 });
    expect((await request(app).get("/api/workspaces").set(auth(expiredToken))).status).toBe(401);
  });

  it("reads and updates the authenticated user's profile", async () => {
    const { token } = await register("Alex Morgan", "alex@example.com");
    const me = await request(app).get("/api/users/me").set(auth(token));
    expect(me.status).toBe(200);
    expect(me.body.data.email).toBe("alex@example.com");

    const badUpdate = await request(app).patch("/api/users/me").set(auth(token)).send({});
    expect(badUpdate.status).toBe(400);

    const updated = await request(app).patch("/api/users/me").set(auth(token)).send({ name: "Alex Mercer" });
    expect(updated.status).toBe(200);
    expect(updated.body.data.name).toBe("Alex Mercer");
  });
});

describe("workspace and project access", () => {
  it("prevents a different user from listing or opening another workspace's project", async () => {
    const owner = await register("Workspace Owner", "owner@example.com");
    const other = await register("Other User", "other@example.com");
    const workspace = await createWorkspace(owner.token);
    const project = await request(app).post("/api/projects").set(auth(owner.token)).send({ name: "Launch plan", workspaceId: workspace._id });
    expect(project.status).toBe(201);
    expect((await request(app).get(`/api/projects?workspaceId=${workspace._id}`).set(auth(other.token))).status).toBe(404);
    expect((await request(app).get(`/api/projects/${project.body.data._id}`).set(auth(other.token))).status).toBe(404);
  });

  it("allows an invited workspace member to access its projects", async () => {
    const owner = await register("Workspace Owner", "owner@example.com");
    const teammate = await register("Teammate", "teammate@example.com");
    const workspace = await createWorkspace(owner.token);
    const invite = await request(app).post(`/api/workspaces/${workspace._id}/members`).set(auth(owner.token)).send({ email: "teammate@example.com" });
    expect(invite.status).toBe(201);
    const project = await request(app).post("/api/projects").set(auth(owner.token)).send({ name: "Shared project", workspaceId: workspace._id });
    const visible = await request(app).get(`/api/projects/${project.body.data._id}`).set(auth(teammate.token));
    expect(visible.status).toBe(200);
  });

  it("validates project data and enforces workspace roles on deletion", async () => {
    const owner = await register("Workspace Owner", "owner@example.com");
    const teammate = await register("Teammate", "teammate@example.com");
    const workspace = await createWorkspace(owner.token);
    await request(app).post(`/api/workspaces/${workspace._id}/members`).set(auth(owner.token)).send({ email: "teammate@example.com" });
    expect((await request(app).post("/api/projects").set(auth(owner.token)).send({ name: "x", workspaceId: workspace._id })).status).toBe(400);
    const project = await request(app).post("/api/projects").set(auth(teammate.token)).send({ name: "Owned by member", workspaceId: workspace._id });
    expect(project.status).toBe(201);
    expect((await request(app).delete(`/api/workspaces/${workspace._id}`).set(auth(teammate.token))).status).toBe(403);
    expect((await request(app).patch(`/api/workspaces/${workspace._id}`).set(auth(teammate.token)).send({ name: "Renamed" })).status).toBe(403);
  });

  it("enforces project ownership on updates/deletion and cascades workspace deletion", async () => {
    const owner = await register("Workspace Owner", "owner@example.com");
    const creator = await register("Creator", "creator@example.com");
    const member = await register("Member", "member@example.com");
    const workspace = await createWorkspace(owner.token);
    await request(app).post(`/api/workspaces/${workspace._id}/members`).set(auth(owner.token)).send({ email: "creator@example.com", role: "member" });
    await request(app).post(`/api/workspaces/${workspace._id}/members`).set(auth(owner.token)).send({ email: "member@example.com", role: "member" });

    const created = await request(app).post("/api/projects").set(auth(creator.token)).send({ name: "Mobile v2", workspaceId: workspace._id });
    expect(created.status).toBe(201);
    const projectId = created.body.data._id;

    expect((await request(app).patch(`/api/projects/${projectId}`).set(auth(member.token)).send({ status: "Completed" })).status).toBe(403);
    expect((await request(app).delete(`/api/projects/${projectId}`).set(auth(member.token))).status).toBe(403);
    expect((await request(app).get("/api/projects?status=Invalid").set(auth(owner.token))).status).toBe(400);

    const doc = await request(app).post("/api/documents").set(auth(creator.token)).send({ title: "Spec", workspaceId: workspace._id, projectId });
    expect(doc.status).toBe(201);
    const deletedProject = await request(app).delete(`/api/projects/${projectId}`).set(auth(creator.token));
    expect(deletedProject.status).toBe(200);
    const remainingDoc = await request(app).get(`/api/documents/${doc.body.data._id}`).set(auth(owner.token));
    expect(remainingDoc.status).toBe(200);
    expect(remainingDoc.body.data.project).toBeNull();

    expect((await request(app).delete(`/api/workspaces/${workspace._id}/members/invalid-id`).set(auth(owner.token))).status).toBe(400);
    expect((await request(app).delete(`/api/workspaces/${workspace._id}/members/${owner.user.id}`).set(auth(owner.token))).status).toBe(400);
    const assignedTask = await request(app).post("/api/tasks").set(auth(owner.token)).send({
      title: "Handoff work", workspaceId: workspace._id, assigneeId: member.user.id,
    });
    expect(assignedTask.status).toBe(201);
    expect((await request(app).delete(`/api/workspaces/${workspace._id}/members/${member.user.id}`).set(auth(owner.token))).status).toBe(200);
    const unassignedTask = await request(app).get(`/api/tasks/${assignedTask.body.data._id}`).set(auth(owner.token));
    expect(unassignedTask.status).toBe(200);
    expect(unassignedTask.body.data.assignee).toBeNull();

    expect((await request(app).delete(`/api/workspaces/${workspace._id}`).set(auth(owner.token))).status).toBe(200);
    expect(await mongoose.model("Document").countDocuments({ workspace: workspace._id })).toBe(0);
  });
});

describe("knowledge documents", () => {
  it("creates, searches, updates, and deletes workspace documents", async () => {
    const { token } = await register();
    const workspace = await createWorkspace(token);
    const created = await request(app).post("/api/documents").set(auth(token)).send({
      title: "Release notes", category: "Engineering", content: "## Rollout\nThe team approved a gradual rollout.", tags: ["release"], workspaceId: workspace._id,
    });
    expect(created.status).toBe(201);
    const documentId = created.body.data._id;
    expect((await request(app).get("/api/documents?q=gradual").set(auth(token))).body.data).toHaveLength(1);
    const updated = await request(app).patch(`/api/documents/${documentId}`).set(auth(token)).send({ title: "Launch notes", content: "Updated decision log" });
    expect(updated.status).toBe(200);
    expect(updated.body.data.title).toBe("Launch notes");
    expect((await request(app).delete(`/api/documents/${documentId}`).set(auth(token))).status).toBe(200);
    expect((await request(app).get(`/api/documents/${documentId}`).set(auth(token))).status).toBe(404);
  });

  it("rejects invalid document data and hides documents from non-members", async () => {
    const owner = await register("Owner", "owner@example.com");
    const other = await register("Other", "other@example.com");
    const workspace = await createWorkspace(owner.token);
    const project = await request(app).post("/api/projects").set(auth(owner.token)).send({ name: "Docs Project", workspaceId: workspace._id });
    expect((await request(app).post("/api/documents").set(auth(owner.token)).send({ title: "x", workspaceId: workspace._id })).status).toBe(400);
    const created = await request(app).post("/api/documents").set(auth(owner.token)).send({ title: "Private note", category: "Product", workspaceId: workspace._id });
    const linked = await request(app).patch(`/api/documents/${created.body.data._id}`).set(auth(owner.token)).send({ projectId: project.body.data._id });
    expect(linked.status).toBe(200);
    expect(linked.body.data.project).toBe(project.body.data._id);
    expect((await request(app).get(`/api/documents?category=Product&projectId=${project.body.data._id}`).set(auth(owner.token))).body.data).toHaveLength(1);
    expect((await request(app).get("/api/documents?category=Unknown").set(auth(owner.token))).status).toBe(400);
    expect((await request(app).get(`/api/documents/${created.body.data._id}`).set(auth(other.token))).status).toBe(404);
  });
});

describe("tasks", () => {
  it("creates assigned tasks and supports status and priority updates", async () => {
    const owner = await register("Owner", "owner@example.com");
    const teammate = await register("Teammate", "teammate@example.com");
    const workspace = await createWorkspace(owner.token);
    await request(app).post(`/api/workspaces/${workspace._id}/members`).set(auth(owner.token)).send({ email: "teammate@example.com" });
    const created = await request(app).post("/api/tasks").set(auth(owner.token)).send({
      title: "Review onboarding flow", priority: "High", dueDate: "2026-12-28", workspaceId: workspace._id, assigneeId: teammate.user.id,
    });
    expect(created.status).toBe(201);
    expect(created.body.data.priority).toBe("High");
    const updated = await request(app).patch(`/api/tasks/${created.body.data._id}`).set(auth(owner.token)).send({ status: "In Progress", priority: "Critical" });
    expect(updated.status).toBe(200);
    expect(updated.body.data.status).toBe("In Progress");
    expect(updated.body.data.priority).toBe("Critical");
    expect((await request(app).get("/api/tasks?status=In%20Progress").set(auth(owner.token))).body.data).toHaveLength(1);
    expect((await request(app).get("/api/tasks?assigneeId=me&priority=Critical&q=onboarding").set(auth(teammate.token))).body.data).toHaveLength(1);
    expect((await request(app).delete(`/api/tasks/${created.body.data._id}`).set(auth(owner.token))).status).toBe(200);
    expect((await request(app).get(`/api/tasks/${created.body.data._id}`).set(auth(owner.token))).status).toBe(404);
  });

  it("validates task fields and rejects assignment outside workspace membership", async () => {
    const owner = await register("Owner", "owner@example.com");
    const other = await register("Other", "other@example.com");
    const workspace = await createWorkspace(owner.token);
    expect((await request(app).post("/api/tasks").set(auth(owner.token)).send({ title: "x", workspaceId: workspace._id })).status).toBe(400);
    expect((await request(app).post("/api/tasks").set(auth(owner.token)).send({ title: "Valid title", workspaceId: workspace._id, priority: "Urgent" })).status).toBe(400);
    const assignment = await request(app).post("/api/tasks").set(auth(owner.token)).send({ title: "Valid title", workspaceId: workspace._id, assigneeId: other.user.id });
    expect(assignment.status).toBe(400);
    expect((await request(app).get("/api/tasks?status=Urgent").set(auth(owner.token))).status).toBe(400);
  });
});

describe("AI assistant", () => {
  it("returns validated task drafts without saving them automatically", async () => {
    const { token } = await register();
    const workspace = await createWorkspace(token);
    process.env.GEMINI_API_KEY = "test-key";
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({
      candidates: [{ content: { parts: [{ text: JSON.stringify({ tasks: [{ title: "Review rollout plan", description: "Check the release checklist.", priority: "High", dueDate: null }] }) }] } }],
    }), { status: 200, headers: { "Content-Type": "application/json" } }));
    const response = await request(app).post("/api/ai").set(auth(token)).send({ action: "generate-tasks", workspaceId: workspace._id, content: "Roll out in stages and review the checklist." });
    expect(response.status).toBe(200);
    expect(response.body.data.result.tasks[0].title).toBe("Review rollout plan");
    expect(await mongoose.model("Task").countDocuments()).toBe(0);
  });

  it("returns a clear configuration error when Gemini is unavailable", async () => {
    const { token } = await register();
    const workspace = await createWorkspace(token);
    const response = await request(app).post("/api/ai").set(auth(token)).send({ action: "summarize", workspaceId: workspace._id, content: "Some workspace notes" });
    expect(response.status).toBe(503);
    expect(response.body.error.message).toMatch(/GEMINI_API_KEY/);
  });

  it("rejects malformed provider output without saving data", async () => {
    const { token } = await register();
    const workspace = await createWorkspace(token);
    process.env.GEMINI_API_KEY = "test-key";
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "not json" }] } }] }), { status: 200 }));
    const response = await request(app).post("/api/ai").set(auth(token)).send({ action: "summarize", workspaceId: workspace._id, content: "Some workspace notes" });
    expect(response.status).toBe(502);
  });

  it("supports document-context Q&A and handles provider HTTP and network failures", async () => {
    const { token } = await register();
    const workspace = await createWorkspace(token);
    const doc = await request(app).post("/api/documents").set(auth(token)).send({
      title: "Launch FAQ", content: "Launch is scheduled for Friday.", workspaceId: workspace._id,
    });
    expect((await request(app).post("/api/ai").set(auth(token)).send({ action: "question", workspaceId: workspace._id, documentId: doc.body.data._id })).status).toBe(400);

    process.env.GEMINI_API_KEY = "test-key";
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response(JSON.stringify({
      candidates: [{ content: { parts: [{ text: JSON.stringify({ answer: "Launch is scheduled for Friday." }) }] } }],
    }), { status: 200 }));
    const answer = await request(app).post("/api/ai").set(auth(token)).send({
      action: "question", workspaceId: workspace._id, documentId: doc.body.data._id, question: "When is launch?",
    });
    expect(answer.status).toBe(200);
    expect(answer.body.data.result.answer).toBe("Launch is scheduled for Friday.");

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response("rate limited", { status: 429 }));
    expect((await request(app).post("/api/ai").set(auth(token)).send({ action: "summarize", workspaceId: workspace._id, content: "Some notes" })).status).toBe(429);

    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(new Error("network down"));
    expect((await request(app).post("/api/ai").set(auth(token)).send({ action: "summarize", workspaceId: workspace._id, content: "Some notes" })).status).toBe(502);
  });
});

describe("dashboard", () => {
  it("returns scoped counts, status breakdown, activity, and upcoming deadlines", async () => {
    const owner = await register("Owner", "owner@example.com");
    const other = await register("Other", "other@example.com");
    const workspace = await createWorkspace(owner.token);
    const otherWorkspace = await createWorkspace(other.token, "Private Space");
    await request(app).post("/api/projects").set(auth(other.token)).send({ name: "Hidden project", workspaceId: otherWorkspace._id });

    const project = await request(app).post("/api/projects").set(auth(owner.token)).send({ name: "Core API", workspaceId: workspace._id });
    await request(app).post("/api/documents").set(auth(owner.token)).send({ title: "API Spec", workspaceId: workspace._id, projectId: project.body.data._id });
    const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
    const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
    await request(app).post("/api/tasks").set(auth(owner.token)).send({ title: "Upcoming task", workspaceId: workspace._id, dueDate: tomorrow, status: "In Progress" });
    await request(app).post("/api/tasks").set(auth(owner.token)).send({ title: "Overdue task", workspaceId: workspace._id, dueDate: yesterday, status: "To Do" });
    await request(app).post("/api/tasks").set(auth(owner.token)).send({ title: "Done task", workspaceId: workspace._id, status: "Completed" });

    const dashboard = await request(app).get("/api/dashboard").set(auth(owner.token));
    expect(dashboard.status).toBe(200);
    expect(dashboard.body.data.counts).toMatchObject({
      workspaces: 1, projects: 1, documents: 1, tasks: 3, completedTasks: 1, pendingTasks: 2, overdueTasks: 1,
    });
    expect(dashboard.body.data.upcomingDeadlines).toHaveLength(1);
    expect(dashboard.body.data.recentActivity.length).toBeGreaterThan(0);
    expect(dashboard.body.data.charts.taskStatus).toEqual([
      { name: "To Do", value: 1 },
      { name: "In Progress", value: 1 },
      { name: "Review", value: 0 },
      { name: "Completed", value: 1 },
    ]);
  });
});

describe("health endpoint", () => {
  it("returns a healthy API response and reports database state", async () => {
    const response = await request(app).get("/api/health");
    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe("ok");
    expect(response.body.data.database).toBe("connected");
  });
});
