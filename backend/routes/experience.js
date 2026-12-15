import express from "express";
import Experience from "../models/Experience.js";
import requireAdmin from "../middleware/requireAdmin.js";

const router = express.Router();

// GET /api/experience -> public, list all, most recent first
router.get("/", async (req, res) => {
  try {
    const experience = await Experience.find().sort({ order: 1, createdAt: -1 });
    res.json(experience);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch experience", error: err.message });
  }
});

// POST /api/experience -> admin only
router.post("/", requireAdmin, async (req, res) => {
  try {
    const exp = await Experience.create(req.body);
    res.status(201).json(exp);
  } catch (err) {
    res.status(400).json({ message: "Failed to create experience", error: err.message });
  }
});

// PUT /api/experience/:id -> admin only
router.put("/:id", requireAdmin, async (req, res) => {
  try {
    const exp = await Experience.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!exp) return res.status(404).json({ message: "Experience not found" });
    res.json(exp);
  } catch (err) {
    res.status(400).json({ message: "Failed to update experience", error: err.message });
  }
});

// DELETE /api/experience/:id -> admin only
router.delete("/:id", requireAdmin, async (req, res) => {
  try {
    const exp = await Experience.findByIdAndDelete(req.params.id);
    if (!exp) return res.status(404).json({ message: "Experience not found" });
    res.json({ message: "Experience deleted" });
  } catch (err) {
    res.status(500).json({ message: "Failed to delete experience", error: err.message });
  }
});

export default router;
