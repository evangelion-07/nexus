import { z } from "zod";
import { objectIdSchema, optionalIdSchema } from "./common.validators.js";

export const aiRequestSchema = z.object({
  action: z.enum(["summarize", "key-points", "action-items", "generate-tasks", "question"]),
  workspaceId: objectIdSchema,
  projectId: optionalIdSchema.optional().default(null),
  documentId: optionalIdSchema.optional().default(null),
  question: z.string().trim().max(2000).optional().default(""),
  content: z.string().max(30_000).optional().default(""),
});
