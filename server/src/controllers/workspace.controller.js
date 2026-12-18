import { User } from "../models/User.js";
import { Workspace } from "../models/Workspace.js";
import { Activity } from "../models/Activity.js";
import { Project } from "../models/Project.js";
import { Document } from "../models/Document.js";
import { Task } from "../models/Task.js";
import { getMembership, requireWorkspaceRole } from "../services/access.service.js";
import { recordActivity } from "../services/activity.service.js";
import { asyncHandler, HttpError, sendData } from "../utils/http.js";

export const listWorkspaces = asyncHandler(async (req, res) => {
  const workspaces = await Workspace.find({ "members.user": req.user.id })
    .populate("owner", "name email")
    .sort({ updatedAt: -1 })
    .lean();
  return sendData(res, workspaces);
});

export const createWorkspace = asyncHandler(async (req, res) => {
  const workspace = await Workspace.create({
    ...req.body,
    owner: req.user.id,
    members: [{ user: req.user.id, role: "owner" }],
  });
  await recordActivity({ workspace: workspace.id, actor: req.user.id, action: "created", entityType: "workspace", entityId: workspace.id, label: workspace.name });
  return sendData(res, workspace, 201);
});

export const getWorkspace = asyncHandler(async (req, res) => {
  const { workspace } = await getMembership(req.params.id, req.user.id);
  await workspace.populate("owner", "name email");
  await workspace.populate("members.user", "name email");
  return sendData(res, workspace);
});

export const updateWorkspace = asyncHandler(async (req, res) => {
  const { workspace } = await requireWorkspaceRole(req.params.id, req.user.id, ["owner", "admin"]);
  Object.assign(workspace, req.body);
  await workspace.save();
  return sendData(res, workspace);
});

export const deleteWorkspace = asyncHandler(async (req, res) => {
  const { workspace, membership } = await requireWorkspaceRole(req.params.id, req.user.id, ["owner"]);
  if (membership.role !== "owner") throw new HttpError(403, "Only the workspace owner can delete this workspace.");
  await Promise.all([
    Project.deleteMany({ workspace: workspace.id }),
    Document.deleteMany({ workspace: workspace.id }),
    Task.deleteMany({ workspace: workspace.id }),
    Activity.deleteMany({ workspace: workspace.id }),
  ]);
  await workspace.deleteOne();
  return sendData(res, { id: workspace.id }, 200, "Workspace deleted.");
});

export const addWorkspaceMember = asyncHandler(async (req, res) => {
  const { workspace, membership } = await requireWorkspaceRole(req.params.id, req.user.id, ["owner", "admin"]);
  if (req.body.role === "admin" && membership.role !== "owner") throw new HttpError(403, "Only the workspace owner can grant admin access.");
  const member = await User.findOne({ email: req.body.email }).select("name email");
  if (!member) throw new HttpError(404, "No Nexus account was found for that email.");
  if (workspace.members.some((entry) => entry.user.toString() === member.id)) throw new HttpError(409, "This person is already a workspace member.");
  workspace.members.push({ user: member.id, role: req.body.role });
  await workspace.save();
  return sendData(res, { id: member.id, name: member.name, email: member.email, role: req.body.role }, 201);
});

export const removeWorkspaceMember = asyncHandler(async (req, res) => {
  const { workspace, membership } = await requireWorkspaceRole(req.params.id, req.user.id, ["owner", "admin"]);
  const targetId = req.params.userId;
  if (workspace.owner.toString() === targetId) throw new HttpError(400, "The workspace owner cannot be removed.");
  const target = workspace.members.find((entry) => entry.user.toString() === targetId);
  if (!target) throw new HttpError(404, "Workspace member not found.");
  if (target.role === "admin" && membership.role !== "owner") throw new HttpError(403, "Only the workspace owner can remove an admin.");
  workspace.members = workspace.members.filter((entry) => entry.user.toString() !== targetId);
  await workspace.save();
  await Task.updateMany({ workspace: workspace.id, assignee: targetId }, { $set: { assignee: null } });
  return sendData(res, { id: targetId }, 200, "Member removed.");
});
