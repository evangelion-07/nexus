import { Activity } from "../models/Activity.js";
import { Document } from "../models/Document.js";
import { Project } from "../models/Project.js";
import { Task } from "../models/Task.js";
import { Workspace } from "../models/Workspace.js";
import { getUserWorkspaceIds } from "../services/access.service.js";
import { asyncHandler, sendData } from "../utils/http.js";

export const getDashboard = asyncHandler(async (req, res) => {
  const workspaceIds = await getUserWorkspaceIds(req.user.id);
  const workspaceFilter = { workspace: { $in: workspaceIds } };
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const twoWeeks = new Date(today);
  twoWeeks.setDate(twoWeeks.getDate() + 14);

  const [workspaces, projects, documents, totalTasks, completedTasks, overdueTasks, pendingTasks, upcomingDeadlines, recent, statusGroups] = await Promise.all([
    Workspace.countDocuments({ _id: { $in: workspaceIds } }),
    Project.countDocuments({ workspace: { $in: workspaceIds } }),
    Document.countDocuments({ workspace: { $in: workspaceIds } }),
    Task.countDocuments(workspaceFilter),
    Task.countDocuments({ ...workspaceFilter, status: "Completed" }),
    Task.countDocuments({ ...workspaceFilter, status: { $ne: "Completed" }, dueDate: { $lt: today } }),
    Task.countDocuments({ ...workspaceFilter, status: { $ne: "Completed" } }),
    Task.find({ ...workspaceFilter, status: { $ne: "Completed" }, dueDate: { $gte: today, $lte: twoWeeks } })
      .populate("project", "name").populate("assignee", "name").sort({ dueDate: 1 }).limit(6).lean(),
    Activity.find({ workspace: { $in: workspaceIds } }).populate("actor", "name").sort({ createdAt: -1 }).limit(8).lean(),
    Task.aggregate([
      { $match: workspaceFilter },
      { $group: { _id: "$status", value: { $sum: 1 } } },
    ]),
  ]);
  const statusMap = new Map(statusGroups.map((entry) => [entry._id, entry.value]));
  const recentActivity = recent.map((item) => ({
    id: item._id,
    actor: item.actor?.name || "A teammate",
    action: item.action,
    entityType: item.entityType,
    entityId: item.entityId,
    label: item.label,
    createdAt: item.createdAt,
  }));
  return sendData(res, {
    counts: {
      workspaces,
      projects,
      documents,
      tasks: totalTasks,
      completedTasks,
      pendingTasks,
      overdueTasks,
    },
    charts: {
      taskStatus: ["To Do", "In Progress", "Review", "Completed"].map((status) => ({
        name: status,
        value: statusMap.get(status) || 0,
      })),
    },
    recentActivity,
    upcomingDeadlines,
  });
});
