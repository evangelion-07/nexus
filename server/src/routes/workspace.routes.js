import { Router } from "express";
import {
  addWorkspaceMember,
  createWorkspace,
  deleteWorkspace,
  getWorkspace,
  listWorkspaces,
  removeWorkspaceMember,
  updateWorkspace,
} from "../controllers/workspace.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { addMemberSchema, createWorkspaceSchema, updateWorkspaceSchema } from "../validators/workspace.validators.js";
import { mongoIdParams, workspaceMemberParams } from "../validators/common.validators.js";

const router = Router();
router.use(authenticate);
router.get("/", listWorkspaces);
router.post("/", validate(createWorkspaceSchema), createWorkspace);
router.get("/:id", validate(mongoIdParams, "params"), getWorkspace);
router.patch("/:id", validate(mongoIdParams, "params"), validate(updateWorkspaceSchema), updateWorkspace);
router.delete("/:id", validate(mongoIdParams, "params"), deleteWorkspace);
router.post("/:id/members", validate(mongoIdParams, "params"), validate(addMemberSchema), addWorkspaceMember);
router.delete("/:id/members/:userId", validate(workspaceMemberParams, "params"), removeWorkspaceMember);
export default router;
