import { Project } from "../models/Project.js";
import { Task } from "../models/Task.js";
import { getMembership, getUserWorkspaceIds, requireWorkspaceRole } from "../services/access.service.js";
import { recordActivity } from "../services/activity.service.js";
import { asyncHandler, HttpError, sendData } from "../utils/http.js";
import { User } from "../models/User.js";
import { taskListQuerySchema } from "../validators/task.validators.js";

function safeSearch(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function verifyReferences(workspace, projectId, assigneeId) {
  if (projectId && !await Project.exists({ _id: projectId, workspace })) {
    throw new HttpError(400, "The selected project does not belong to this workspace.");
  }
  if (assigneeId) {
    const member = await User.exists({ _id: assigneeId });
    const workspaceDoc = await getMembership(workspace, assigneeId).catch(() => null);
    if (!member || !workspaceDoc) throw new HttpError(400, "The assignee must be a member of this workspace.");
  }
}

export const listTasks = asyncHandler(async (req, res) => {
  const query = taskListQuerySchema.parse(req.query);
  const workspaceIds = query.workspaceId
    ? [(await getMembership(query.workspaceId, req.user.id)).workspace.id]
    : await getUserWorkspaceIds(req.user.id);
  const filter = { workspace: { $in: workspaceIds } };
  if (query.status) filter.status = query.status;
  if (query.priority) filter.priority = query.priority;
  if (query.projectId) filter.project = query.projectId;
  if (query.assigneeId === "me") filter.assignee = req.user.id;
  else if (query.assigneeId) filter.assignee = query.assigneeId;
  if (query.q) filter.$or = [
    { title: { $regex: safeSearch(query.q), $options: "i" } },
    { description: { $regex: safeSearch(query.q), $options: "i" } },
  ];
  const tasks = await Task.find(filter)
    .populate("project", "name")
    .populate("assignee", "name email")
    .populate("createdBy", "name")
    .sort({ dueDate: 1, updatedAt: -1 })
    .lean();
  return sendData(res, tasks);
});

export const createTask = asyncHandler(async (req, res) => {
  const { workspace } = await requireWorkspaceRole(req.body.workspaceId, req.user.id);
  await verifyReferences(workspace.id, req.body.projectId, req.body.assigneeId);
  const task = await Task.create({
    title: req.body.title,
    description: req.body.description,
    status: req.body.status,
    priority: req.body.priority,
    dueDate: req.body.dueDate || null,
    workspace: workspace.id,
    project: req.body.projectId,
    assignee: req.body.assigneeId,
    createdBy: req.user.id,
  });
  await recordActivity({ workspace: workspace.id, actor: req.user.id, action: "created", entityType: "task", entityId: task.id, label: task.title });
  return sendData(res, task, 201);
});

export const getTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id).populate("project", "name").populate("assignee", "name email");
  if (!task) throw new HttpError(404, "Task not found.");
  await getMembership(task.workspace, req.user.id);
  return sendData(res, task);
});

export const updateTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) throw new HttpError(404, "Task not found.");
  await requireWorkspaceRole(task.workspace, req.user.id);
  await verifyReferences(
    task.workspace,
    Object.hasOwn(req.body, "projectId") ? req.body.projectId : task.project,
    Object.hasOwn(req.body, "assigneeId") ? req.body.assigneeId : task.assignee,
  );
  const updates = { ...req.body };
  if (Object.hasOwn(updates, "projectId")) updates.project = updates.projectId;
  if (Object.hasOwn(updates, "assigneeId")) updates.assignee = updates.assigneeId;
  delete updates.projectId;
  delete updates.assigneeId;
  Object.assign(task, updates);
  await task.save();
  await recordActivity({ workspace: task.workspace, actor: req.user.id, action: "updated", entityType: "task", entityId: task.id, label: task.title });
  return sendData(res, task);
});

export const deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) throw new HttpError(404, "Task not found.");
  await requireWorkspaceRole(task.workspace, req.user.id);
  await task.deleteOne();
  await recordActivity({ workspace: task.workspace, actor: req.user.id, action: "deleted", entityType: "task", entityId: task.id, label: task.title });
  return sendData(res, { id: task.id }, 200, "Task deleted.");
});
