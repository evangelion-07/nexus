import mongoose from "mongoose";

const activitySchema = new mongoose.Schema({
  workspace: { type: mongoose.Schema.Types.ObjectId, ref: "Workspace", required: true, index: true },
  actor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  action: { type: String, required: true, maxlength: 80 },
  entityType: { type: String, enum: ["project", "document", "task", "workspace"], required: true },
  entityId: { type: mongoose.Schema.Types.ObjectId, required: true },
  label: { type: String, required: true, maxlength: 180 },
}, { timestamps: true });

activitySchema.index({ workspace: 1, createdAt: -1 });
export const Activity = mongoose.models.Activity || mongoose.model("Activity", activitySchema);
