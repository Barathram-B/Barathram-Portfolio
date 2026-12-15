import mongoose from "mongoose";

const projectSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    image: { type: String, default: "" }, // URL to a screenshot/thumbnail
    tags: { type: [String], default: [] }, // e.g. ["React", "Node.js", "MongoDB"]
    githubLink: { type: String, default: "" },
    liveLink: { type: String, default: "" },
    featured: { type: Boolean, default: false },
    order: { type: Number, default: 0 }, // lower = shown first
  },
  { timestamps: true }
);

export default mongoose.model("Project", projectSchema);
