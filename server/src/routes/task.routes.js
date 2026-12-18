import { Router } from "express";
import { createTask, deleteTask, getTask, listTasks, updateTask } from "../controllers/task.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { mongoIdParams } from "../validators/common.validators.js";
import { createTaskSchema, updateTaskSchema } from "../validators/task.validators.js";

const router = Router();
router.use(authenticate);
router.get("/", listTasks);
router.post("/", validate(createTaskSchema), createTask);
router.get("/:id", validate(mongoIdParams, "params"), getTask);
router.patch("/:id", validate(mongoIdParams, "params"), validate(updateTaskSchema), updateTask);
router.delete("/:id", validate(mongoIdParams, "params"), deleteTask);
export default router;
