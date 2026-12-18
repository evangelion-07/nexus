import { z } from "zod";

export const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, "A valid identifier is required.");
export const optionalIdSchema = objectIdSchema.nullish().transform((value) => value || null);
export const workspaceIdQuery = z.object({ workspaceId: objectIdSchema.optional() }).passthrough();
export const mongoIdParams = z.object({ id: objectIdSchema });
export const workspaceMemberParams = z.object({ id: objectIdSchema, userId: objectIdSchema });
