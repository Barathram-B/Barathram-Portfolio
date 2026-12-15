import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { initializeApp } from "firebase/app";
import { doc, getFirestore, serverTimestamp, setDoc } from "firebase/firestore";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = path.resolve(__dirname, "../.env");

function loadEnv(filePath) {
  if (!fs.existsSync(filePath)) {
    console.error("Missing frontend/.env file. Copy frontend/.env.example to frontend/.env and add your Firebase keys first.");
    process.exit(1);
  }
  const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    let value = trimmed.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

loadEnv(envPath);

const firebaseConfig = {
  apiKey: process.env.VITE_FIREBASE_API_KEY,
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.VITE_FIREBASE_APP_ID,
};

if (!firebaseConfig.apiKey || !firebaseConfig.projectId || firebaseConfig.apiKey.startsWith("your_")) {
  console.error("Please fill in your real Firebase credentials in frontend/.env before seeding.");
  process.exit(1);
}

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const profileData = {
  name: "BARATHRAM",
  firstName: "BARATH",
  lastName: "RAM",
  fullName: "Barathram B",
  role: "FULLSTACK AND AI DEVELOPER",
  heroRole: "FULL STACK AND AI DEVELOPER",
  navbarRole: "Full Stack & AI Developer",
  tagline:
    "I build fast, intelligent web applications — from pixel-perfect interfaces to the AI systems running behind them.",
  heroDescription:
    "Crafting intelligent web systems and machine learning pipelines. Specialized in full-stack architecture, cognitive AI models, and immersive interactive interfaces.",
  available: true,
  photo: "/profile.jpg",
  aboutPhoto: "/about-portrait.png",
  cvUrl: "/cv.pdf",
  email: "barathram0206@gmail.com",
  formsubmitEmail: process.env.VITE_FORMSUBMIT_EMAIL || "barathram0206@gmail.com",
  phone: "+91 7010339757",
  location: "Chennai, Tamil Nadu, India",
  github: "https://github.com/Barathram-B",
  linkedin: "https://linkedin.com/in/barathramb2006",
  leetcode: "https://leetcode.com",
  instagram: "",
  idTag: "ID // DEV-2026",
  about: [
    "I'm a Full Stack and AI Developer who enjoys turning ideas into working products — from the database schema all the way up to the pixels on screen.",
    "Currently pursuing my B.Tech in Artificial Intelligence and Data Science at Velammal Engineering College, I spend my time building full-stack applications, experimenting with AI-driven features, and refining my craft one project at a time.",
    "I care about clean code, thoughtful design, and shipping things that actually work.",
  ],
};

const skillsData = {
  frontend: ["HTML5", "CSS3", "JavaScript", "React"],
  backend: ["Node.js", "Express", "PostgreSQL", "MongoDB", "MySQL"],
  tools: ["Git", "Postman", "GitHub", "VS Code"],
  java: ["Git", "Postman", "GitHub", "VS Code"],
};

const educationData = [
  {
    id: "edu-2",
    degree: "Bachelor of Technology",
    field: "Artificial Intelligence and Data Science",
    institution: "Velammal Engineering College",
    location: "Chennai",
    duration: "2024 - 2028",
    order: 1,
  },
  {
    id: "edu-1",
    degree: "High School",
    field: "SSLC / HSC",
    institution: "Paramakudi Lions Matric Higher Secondary School",
    location: "Paramakudi",
    duration: "2023 - 2024",
    order: 2,
  },
];

const projectsData = [
  {
    id: "proj-1",
    title: "Your Project Title Here",
    description:
      "Built a responsive full-stack web interface with React.\nIntegrated Firebase Firestore for real-time content updates.\nOptimized image delivery and mobile layout across screen sizes.",
    image: "https://via.placeholder.com/800x500/1a0f2e/8b5cf6?text=Project+Screenshot",
    tags: ["React", "Firebase", "Tailwind"],
    githubLink: "https://github.com/Barathram-B",
    liveLink: "https://your-live-project-link.com",
    featured: true,
    order: 1,
  },
  {
    id: "proj-2",
    title: "Second Project Title",
    description:
      "Designed an AI workflow pipeline using Python and Flask.\nBuilt clean API endpoints for fast model inference.\nPackaged and documented the project for easy deployment.",
    image: "https://via.placeholder.com/800x500/1a0f2e/8b5cf6?text=Project+Screenshot",
    tags: ["Python", "AI", "Flask"],
    githubLink: "https://github.com/Barathram-B",
    liveLink: "",
    featured: false,
    order: 2,
  },
];

const experienceData = [
  {
    id: "exp-1",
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
  console.log(`Seeding Firestore project "${firebaseConfig.projectId}"...`);

  await setDoc(doc(db, "portfolio", "profile"), profileData);
  await setDoc(doc(db, "portfolio", "skills"), skillsData);

  for (const edu of educationData) {
    await setDoc(doc(db, "education", edu.id), edu);
  }

  for (const project of projectsData) {
    await setDoc(doc(db, "projects", project.id), {
      ...project,
      createdAt: serverTimestamp(),
    });
  }

  for (const exp of experienceData) {
    await setDoc(doc(db, "experience", exp.id), {
      ...exp,
      createdAt: serverTimestamp(),
    });
  }

  console.log("Firestore seed complete!");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Firestore seed failed:", err.message);
  process.exit(1);
});
