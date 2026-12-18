import { Workspace } from "../models/Workspace.js";
import { HttpError } from "../utils/http.js";

export async function getMembership(workspaceId, userId) {
  const workspace = await Workspace.findOne({ _id: workspaceId, "members.user": userId });
  if (!workspace) throw new HttpError(404, "Workspace not found or access denied.");
  const membership = workspace.members.find((entry) => entry.user.toString() === userId.toString());
  return { workspace, membership };
}

export async function requireWorkspaceRole(workspaceId, userId, allowedRoles = ["owner", "admin", "member"]) {
  const result = await getMembership(workspaceId, userId);
  if (!allowedRoles.includes(result.membership.role)) throw new HttpError(403, "You do not have permission to perform this action.");
  return result;
}

export async function getUserWorkspaceIds(userId) {
  const workspaces = await Workspace.find({ "members.user": userId }).select("_id").lean();
  return workspaces.map((workspace) => workspace._id);
}
