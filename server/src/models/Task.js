import mongoose from "mongoose";

const taskSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, minlength: 2, maxlength: 180 },
  description: { type: String, trim: true, maxlength: 5000, default: "" },
  status: { type: String, enum: ["To Do", "In Progress", "Review", "Completed"], default: "To Do", index: true },
  priority: { type: String, enum: ["Low", "Medium", "High", "Critical"], default: "Medium", index: true },
  dueDate: { type: Date, default: null, index: true },
  workspace: { type: mongoose.Schema.Types.ObjectId, ref: "Workspace", required: true, index: true },
  project: { type: mongoose.Schema.Types.ObjectId, ref: "Project", default: null, index: true },
  assignee: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
}, { timestamps: true });

taskSchema.index({ workspace: 1, status: 1, dueDate: 1 });
export const Task = mongoose.models.Task || mongoose.model("Task", taskSchema);
