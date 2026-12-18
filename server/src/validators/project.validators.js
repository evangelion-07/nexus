import { z } from "zod";
import { objectIdSchema } from "./common.validators.js";

const statuses = ["Planning", "Active", "On Hold", "Completed"];
export const createProjectSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(3000).optional().default(""),
  status: z.enum(statuses).optional().default("Active"),
  workspaceId: objectIdSchema,
});
export const updateProjectSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(3000).optional(),
  status: z.enum(statuses).optional(),
}).refine((value) => Object.keys(value).length > 0);
export const projectListQuerySchema = z.object({
  workspaceId: objectIdSchema.optional(),
  status: z.enum(statuses).optional(),
  q: z.string().trim().max(120).optional(),
});
