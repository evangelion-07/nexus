import { Router } from "express";
import { createProject, deleteProject, getProject, listProjects, updateProject } from "../controllers/project.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { mongoIdParams } from "../validators/common.validators.js";
import { createProjectSchema, updateProjectSchema } from "../validators/project.validators.js";

const router = Router();
router.use(authenticate);
router.get("/", listProjects);
router.post("/", validate(createProjectSchema), createProject);
router.get("/:id", validate(mongoIdParams, "params"), getProject);
router.patch("/:id", validate(mongoIdParams, "params"), validate(updateProjectSchema), updateProject);
router.delete("/:id", validate(mongoIdParams, "params"), deleteProject);
export default router;
