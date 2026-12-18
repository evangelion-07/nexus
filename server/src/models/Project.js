import mongoose from "mongoose";

const projectSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
  description: { type: String, trim: true, maxlength: 3000, default: "" },
  status: { type: String, enum: ["Planning", "Active", "On Hold", "Completed"], default: "Active" },
  workspace: { type: mongoose.Schema.Types.ObjectId, ref: "Workspace", required: true, index: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
}, { timestamps: true });

projectSchema.index({ workspace: 1, name: 1 });
export const Project = mongoose.models.Project || mongoose.model("Project", projectSchema);
