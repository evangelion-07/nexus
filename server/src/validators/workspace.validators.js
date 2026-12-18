import { z } from "zod";

export const createWorkspaceSchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(2000).optional().default(""),
});
export const updateWorkspaceSchema = createWorkspaceSchema.partial().refine((value) => Object.keys(value).length > 0);
export const addMemberSchema = z.object({
  email: z.string().trim().email().transform((value) => value.toLowerCase()),
  role: z.enum(["member", "admin"]).default("member"),
});
