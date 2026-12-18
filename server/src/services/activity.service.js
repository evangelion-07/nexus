import { Activity } from "../models/Activity.js";

export function recordActivity({ workspace, actor, action, entityType, entityId, label }) {
  return Activity.create({ workspace, actor, action, entityType, entityId, label });
}
