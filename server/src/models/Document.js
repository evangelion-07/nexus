import mongoose from "mongoose";

const documentSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, minlength: 2, maxlength: 180 },
  category: { type: String, enum: ["General", "Engineering", "Product", "Meeting notes", "Research", "Process"], default: "General" },
  content: { type: String, default: "", maxlength: 100_000 },
  tags: [{ type: String, trim: true, maxlength: 40 }],
  workspace: { type: mongoose.Schema.Types.ObjectId, ref: "Workspace", required: true, index: true },
  project: { type: mongoose.Schema.Types.ObjectId, ref: "Project", default: null, index: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
}, { timestamps: true });

documentSchema.index({ workspace: 1, title: "text", content: "text" });
export const Document = mongoose.models.Document || mongoose.model("Document", documentSchema);
