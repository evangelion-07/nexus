import { Router } from "express";
import { runAssistant } from "../controllers/ai.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { aiRequestSchema } from "../validators/ai.validators.js";

const router = Router();
router.use(authenticate);
router.post("/", validate(aiRequestSchema), runAssistant);
export default router;
