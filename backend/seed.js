// Run this once to populate your database with starter data.
// Usage:  npm run seed
import mongoose from "mongoose";
import dotenv from "dotenv";
import Project from "./models/Project.js";
import Experience from "./models/Experience.js";

dotenv.config();

const sampleProjects = [
  {
    title: "Your Project Title Here",
    description:
      "Describe what the project does, the problem it solves, and any interesting technical details. Two to four sentences reads best.",
    image: "https://via.placeholder.com/800x500/1a0f2e/8b5cf6?text=Project+Screenshot",
    tags: ["React", "Node.js", "MongoDB"],
    githubLink: "https://github.com/your-username/your-repo",
    liveLink: "https://your-live-project-link.com",
    featured: true,
    order: 1,
  },
  {
    title: "Second Project Title",
    description: "Another project description goes here. Replace with your real project details.",
    image: "https://via.placeholder.com/800x500/1a0f2e/8b5cf6?text=Project+Screenshot",
    tags: ["Python", "AI", "Flask"],
    githubLink: "https://github.com/your-username/your-repo-2",
    liveLink: "",
    featured: false,
    order: 2,
  },
];

const sampleExperience = [
  {
    role: "Frontend Team Member",
    organization: "Velammal Engineering College",
    description:
      "Contributing to frontend development for college tech initiatives, collaborating with a team to build and maintain web interfaces using modern frameworks and best practices.",
    startDate: "2025",
    endDate: "Present",
    current: true,
    order: 1,
  },
];

async function seed() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("Connected to MongoDB, seeding...");

    await Project.deleteMany({});
    await Experience.deleteMany({});

    await Project.insertMany(sampleProjects);
    await Experience.insertMany(sampleExperience);

    console.log("Seed complete! Projects and experience added.");
    process.exit(0);
  } catch (err) {
    console.error("Seed failed:", err.message);
    process.exit(1);
  }
}

seed();
