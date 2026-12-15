import mongoose from "mongoose";

const experienceSchema = new mongoose.Schema(
  {
    role: { type: String, required: true, trim: true }, // e.g. "Frontend Team Member"
    organization: { type: String, required: true, trim: true }, // e.g. "Velammal Engineering College"
    description: { type: String, required: true },
    startDate: { type: String, required: true }, // e.g. "2024"
    endDate: { type: String, default: "Present" }, // e.g. "2025" or "Present"
    current: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model("Experience", experienceSchema);
