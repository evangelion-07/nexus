import { Document } from "../models/Document.js";
import { Project } from "../models/Project.js";
import { Task } from "../models/Task.js";
import { getMembership, getUserWorkspaceIds, requireWorkspaceRole } from "../services/access.service.js";
import { recordActivity } from "../services/activity.service.js";
import { asyncHandler, HttpError, sendData } from "../utils/http.js";
import { projectListQuerySchema } from "../validators/project.validators.js";

export const listProjects = asyncHandler(async (req, res) => {
  const query = projectListQuerySchema.parse(req.query);
  const workspaceIds = query.workspaceId
    ? [(await getMembership(query.workspaceId, req.user.id)).workspace.id]
    : await getUserWorkspaceIds(req.user.id);
  const filter = { workspace: { $in: workspaceIds } };
  if (query.status) filter.status = query.status;
  if (query.q) filter.name = { $regex: query.q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
  const projects = await Project.find(filter).populate("owner", "name").sort({ updatedAt: -1 }).lean();
  return sendData(res, projects);
});

export const createProject = asyncHandler(async (req, res) => {
  const { workspace } = await requireWorkspaceRole(req.body.workspaceId, req.user.id);
  const project = await Project.create({
    name: req.body.name,
    description: req.body.description,
    status: req.body.status,
    workspace: workspace.id,
    owner: req.user.id,
  });
  await recordActivity({ workspace: workspace.id, actor: req.user.id, action: "created", entityType: "project", entityId: project.id, label: project.name });
  return sendData(res, project, 201);
});

export const getProject = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id).populate("owner", "name email");
  if (!project) throw new HttpError(404, "Project not found.");
  await getMembership(project.workspace, req.user.id);
  return sendData(res, project);
});

export const updateProject = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) throw new HttpError(404, "Project not found.");
  const { membership } = await getMembership(project.workspace, req.user.id);
  if (project.owner.toString() !== req.user.id && !["owner", "admin"].includes(membership.role)) {
    throw new HttpError(403, "Only the project owner or a workspace admin can edit this project.");
  }
  Object.assign(project, req.body);
  await project.save();
  return sendData(res, project);
});

export const deleteProject = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) throw new HttpError(404, "Project not found.");
  const { membership } = await getMembership(project.workspace, req.user.id);
  if (project.owner.toString() !== req.user.id && !["owner", "admin"].includes(membership.role)) {
    throw new HttpError(403, "Only the project owner or a workspace admin can delete this project.");
  }
  await Promise.all([
    Document.updateMany({ project: project.id }, { $set: { project: null } }),
    Task.updateMany({ project: project.id }, { $set: { project: null } }),
  ]);
  await project.deleteOne();
  return sendData(res, { id: project.id }, 200, "Project deleted. Related documents and tasks were kept in the workspace.");
});
