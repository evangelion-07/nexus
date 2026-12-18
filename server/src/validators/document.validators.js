import { z } from "zod";
import { objectIdSchema, optionalIdSchema } from "./common.validators.js";

const categories = ["General", "Engineering", "Product", "Meeting notes", "Research", "Process"];
export const createDocumentSchema = z.object({
  title: z.string().trim().min(2).max(180),
  content: z.string().max(100_000).optional().default(""),
  category: z.enum(categories).optional().default("General"),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).optional().default([]),
  workspaceId: objectIdSchema,
  projectId: optionalIdSchema.optional().default(null),
});
export const updateDocumentSchema = z.object({
  title: z.string().trim().min(2).max(180).optional(),
  content: z.string().max(100_000).optional(),
  category: z.enum(categories).optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
  projectId: optionalIdSchema.optional(),
}).refine((value) => Object.keys(value).length > 0);
export const documentListQuerySchema = z.object({
  workspaceId: objectIdSchema.optional(),
  projectId: objectIdSchema.optional(),
  category: z.enum(categories).optional(),
  q: z.string().trim().max(150).optional(),
});
