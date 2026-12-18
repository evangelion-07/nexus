import { Router } from "express";
import { createDocument, deleteDocument, getDocument, listDocuments, updateDocument } from "../controllers/document.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { mongoIdParams } from "../validators/common.validators.js";
import { createDocumentSchema, updateDocumentSchema } from "../validators/document.validators.js";

const router = Router();
router.use(authenticate);
router.get("/", listDocuments);
router.post("/", validate(createDocumentSchema), createDocument);
router.get("/:id", validate(mongoIdParams, "params"), getDocument);
router.patch("/:id", validate(mongoIdParams, "params"), validate(updateDocumentSchema), updateDocument);
router.delete("/:id", validate(mongoIdParams, "params"), deleteDocument);
export default router;
