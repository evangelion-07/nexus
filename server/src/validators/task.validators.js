import { z } from "zod";
import { objectIdSchema, optionalIdSchema } from "./common.validators.js";

export const taskStatuses = ["To Do", "In Progress", "Review", "Completed"];
export const taskPriorities = ["Low", "Medium", "High", "Critical"];
const dueDate = z.union([z.string().datetime({ offset: true }), z.string().date()]).nullable().optional();

export const createTaskSchema = z.object({
  title: z.string().trim().min(2).max(180),
  description: z.string().trim().max(5000).optional().default(""),
  status: z.enum(taskStatuses).optional().default("To Do"),
  priority: z.enum(taskPriorities).optional().default("Medium"),
  dueDate,
  workspaceId: objectIdSchema,
  projectId: optionalIdSchema.optional().default(null),
  assigneeId: optionalIdSchema.optional().default(null),
});

export const updateTaskSchema = z.object({
  title: z.string().trim().min(2).max(180).optional(),
  description: z.string().trim().max(5000).optional(),
  status: z.enum(taskStatuses).optional(),
  priority: z.enum(taskPriorities).optional(),
  dueDate,
  projectId: optionalIdSchema.optional(),
  assigneeId: optionalIdSchema.optional(),
}).refine((value) => Object.keys(value).length > 0);
export const taskListQuerySchema = z.object({
  workspaceId: objectIdSchema.optional(),
  projectId: objectIdSchema.optional(),
  status: z.enum(taskStatuses).optional(),
  priority: z.enum(taskPriorities).optional(),
  assigneeId: z.union([z.literal("me"), objectIdSchema]).optional(),
  q: z.string().trim().max(150).optional(),
});
