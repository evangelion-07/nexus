import { Router } from "express";
import { getProfile, updateProfile } from "../controllers/user.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { updateProfileSchema } from "../validators/user.validators.js";

const router = Router();
router.use(authenticate);
router.get("/me", getProfile);
router.patch("/me", validate(updateProfileSchema), updateProfile);
export default router;
