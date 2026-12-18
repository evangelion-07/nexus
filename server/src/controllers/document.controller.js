import { Document } from "../models/Document.js";
import { Project } from "../models/Project.js";
import { getMembership, getUserWorkspaceIds, requireWorkspaceRole } from "../services/access.service.js";
import { recordActivity } from "../services/activity.service.js";
import { asyncHandler, HttpError, sendData } from "../utils/http.js";
import { documentListQuerySchema } from "../validators/document.validators.js";

function safeSearch(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function verifyProject(workspaceId, projectId) {
  if (!projectId) return;
  if (!await Project.exists({ _id: projectId, workspace: workspaceId })) throw new HttpError(400, "The selected project does not belong to this workspace.");
}

export const listDocuments = asyncHandler(async (req, res) => {
  const query = documentListQuerySchema.parse(req.query);
  const workspaceIds = query.workspaceId
    ? [(await getMembership(query.workspaceId, req.user.id)).workspace.id]
    : await getUserWorkspaceIds(req.user.id);
  const filter = { workspace: { $in: workspaceIds } };
  if (query.projectId) filter.project = query.projectId;
  if (query.category) filter.category = query.category;
  if (query.q) filter.$or = [
    { title: { $regex: safeSearch(query.q), $options: "i" } },
    { content: { $regex: safeSearch(query.q), $options: "i" } },
    { tags: { $regex: safeSearch(query.q), $options: "i" } },
  ];
  const documents = await Document.find(filter).populate("project", "name").populate("updatedBy", "name").sort({ updatedAt: -1 }).lean();
  return sendData(res, documents);
});

export const createDocument = asyncHandler(async (req, res) => {
  const { workspace } = await requireWorkspaceRole(req.body.workspaceId, req.user.id);
  await verifyProject(workspace.id, req.body.projectId);
  const document = await Document.create({
    title: req.body.title,
    content: req.body.content,
    category: req.body.category,
    tags: req.body.tags,
    workspace: workspace.id,
    project: req.body.projectId,
    createdBy: req.user.id,
    updatedBy: req.user.id,
  });
  await recordActivity({ workspace: workspace.id, actor: req.user.id, action: "created", entityType: "document", entityId: document.id, label: document.title });
  return sendData(res, document, 201);
});

export const getDocument = asyncHandler(async (req, res) => {
  const document = await Document.findById(req.params.id).populate("project", "name").populate("createdBy", "name").populate("updatedBy", "name");
  if (!document) throw new HttpError(404, "Document not found.");
  await getMembership(document.workspace, req.user.id);
  return sendData(res, document);
});

export const updateDocument = asyncHandler(async (req, res) => {
  const document = await Document.findById(req.params.id);
  if (!document) throw new HttpError(404, "Document not found.");
  await requireWorkspaceRole(document.workspace, req.user.id);
  if (Object.hasOwn(req.body, "projectId")) await verifyProject(document.workspace, req.body.projectId);
  const updates = { ...req.body, updatedBy: req.user.id };
  if (Object.hasOwn(updates, "projectId")) {
    updates.project = updates.projectId;
    delete updates.projectId;
  }
  Object.assign(document, updates);
  await document.save();
  await recordActivity({ workspace: document.workspace, actor: req.user.id, action: "updated", entityType: "document", entityId: document.id, label: document.title });
  return sendData(res, document);
});

export const deleteDocument = asyncHandler(async (req, res) => {
  const document = await Document.findById(req.params.id);
  if (!document) throw new HttpError(404, "Document not found.");
  await requireWorkspaceRole(document.workspace, req.user.id);
  await document.deleteOne();
  await recordActivity({ workspace: document.workspace, actor: req.user.id, action: "deleted", entityType: "document", entityId: document.id, label: document.title });
  return sendData(res, { id: document.id }, 200, "Document deleted.");
});
