import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { db, isFirebaseConfigured, storage } from "./config.js";
import {
  education as defaultEducation,
  profile as defaultProfile,
  skills as defaultSkills,
} from "../data/config.js";

const DEFAULT_HERO_DESCRIPTION =
  "Crafting intelligent web systems and machine learning pipelines. Specialized in full-stack architecture, cognitive AI models, and immersive interactive interfaces.";

export function optimizeCloudinaryUrl(url) {
  if (!url || typeof url !== "string") return "";
  const marker = "/image/upload/";
  const idx = url.indexOf(marker);
  if (idx === -1) return url;

  const after = url.slice(idx + marker.length);
  // If no explicit transforms are already present before version/public_id
  if (/^v\d+\//.test(after)) {
    return `${url.slice(0, idx + marker.length)}f_auto,q_auto,c_limit,w_1200/${after}`;
  }
  return url;
}

async function resolveAssetUrl(value, fallback) {
  const target = value || fallback || "";
  if (!target) return "";
  if (!storage) return optimizeCloudinaryUrl(target);

  if (target.startsWith("gs://") || target.startsWith("storage:")) {
    const path = target.startsWith("storage:")
      ? target.slice("storage:".length)
      : target;
    try {
      return await getDownloadURL(ref(storage, path));
    } catch {
      return fallback || "";
    }
  }

  return optimizeCloudinaryUrl(target);
}

function normalizeSkillList(list, fallbackList) {
  const source = Array.isArray(list) ? list : fallbackList || [];
  return source
    .map((item) => {
      if (typeof item === "string") return { name: item };
      if (item && typeof item === "object" && item.name) {
        return { name: String(item.name) };
      }
      return null;
    })
    .filter(Boolean);
}

export function normalizeSkills(raw) {
  if (!raw || typeof raw !== "object") {
    return {
      frontend: normalizeSkillList(defaultSkills.frontend),
      backend: normalizeSkillList(defaultSkills.backend),
      tools: normalizeSkillList(defaultSkills.tools),
      java: normalizeSkillList(defaultSkills.java),
    };
  }

  const entries = Object.entries(raw).filter(([, value]) => Array.isArray(value));
  if (entries.length === 0) {
    return {
      frontend: normalizeSkillList(defaultSkills.frontend),
      backend: normalizeSkillList(defaultSkills.backend),
      tools: normalizeSkillList(defaultSkills.tools),
      java: normalizeSkillList(defaultSkills.java),
    };
  }

  const preferredOrder = ["frontend", "backend", "tools", "java"];
  const orderedKeys = [
    ...preferredOrder.filter((k) => k in raw && Array.isArray(raw[k])),
    ...entries.map(([k]) => k).filter((k) => !preferredOrder.includes(k)),
  ];

  const normalized = {};
  for (const key of orderedKeys) {
    normalized[key] = normalizeSkillList(raw[key]);
  }
  return normalized;
}

export async function normalizeProfile(raw) {
  const data = raw || {};

  const aboutValue = Array.isArray(data.about)
    ? data.about.filter(Boolean).map(String)
    : typeof data.about === "string" && data.about.trim()
      ? data.about
          .split(/\n+/)
          .map((line) => line.trim())
          .filter(Boolean)
      : defaultProfile.about;

  const photo = await resolveAssetUrl(data.photo, defaultProfile.photo);
  const aboutPhoto = await resolveAssetUrl(
    data.aboutPhoto,
    data.photo && data.photo !== "/profile.jpg" ? photo : "/about-portrait.png"
  );
  const resume = await resolveAssetUrl(
    data.cvUrl || data.cv || data.resume,
    defaultProfile.resume
  );
  const resumeImage = await resolveAssetUrl(data.resumeImage, "");

  const github =
    data.github || data.socials?.github || defaultProfile.socials.github;
  const linkedin =
    data.linkedin || data.socials?.linkedin || defaultProfile.socials.linkedin;
  const leetcode =
    data.leetcode ?? data.socials?.leetcode ?? defaultProfile.socials.leetcode ?? "";
  const instagram =
    data.instagram ||
    data.socials?.instagram ||
    defaultProfile.socials.instagram ||
    "";

  return {
    ...defaultProfile,
    ...data,
    firstName: data.firstName || "BARATH",
    lastName: data.lastName || "RAM",
    heroRole: data.heroRole || data.role || "FULL STACK AND AI DEVELOPER",
    heroDescription:
      data.heroDescription || data.tagline || DEFAULT_HERO_DESCRIPTION,
    photo,
    aboutPhoto,
    resume,
    cvUrl: resume,
    resumeImage,
    idTag: data.idTag || "ID // DEV-2026",
    about: aboutValue,
    socials: {
      github,
      linkedin,
      leetcode,
      instagram,
    },
  };
}

function sortByOrder(items) {
  return [...items].sort((a, b) => {
    const orderA = typeof a.order === "number" ? a.order : Number.MAX_SAFE_INTEGER;
    const orderB = typeof b.order === "number" ? b.order : Number.MAX_SAFE_INTEGER;
    return orderA - orderB;
  });
}

function sortProjects(items) {
  return [...items].sort((a, b) => {
    const featDiff = Number(Boolean(b.featured)) - Number(Boolean(a.featured));
    if (featDiff !== 0) return featDiff;
    const orderA = typeof a.order === "number" ? a.order : Number.MAX_SAFE_INTEGER;
    const orderB = typeof b.order === "number" ? b.order : Number.MAX_SAFE_INTEGER;
    return orderA - orderB;
  });
}

export async function fetchPortfolioContent() {
  const initialProfile = await normalizeProfile(null);
  const initialSkills = normalizeSkills(null);

  if (!isFirebaseConfigured || !db) {
    return {
      configured: false,
      profile: initialProfile,
      skills: initialSkills,
      skillIcons: {},
      education: defaultEducation,
      projects: [],
      projectsStatus: "error",
      experience: [],
      experienceStatus: "error",
    };
  }

  const [profileRes, skillsRes, educationRes, projectsRes, experienceRes] =
    await Promise.allSettled([
      getDoc(doc(db, "portfolio", "profile")),
      getDoc(doc(db, "portfolio", "skills")),
      getDocs(collection(db, "education")),
      getDocs(collection(db, "projects")),
      getDocs(collection(db, "experience")),
    ]);

  const profileData =
    profileRes.status === "fulfilled" && profileRes.value.exists()
      ? await normalizeProfile(profileRes.value.data())
      : initialProfile;

  const rawSkills =
    skillsRes.status === "fulfilled" && skillsRes.value.exists()
      ? skillsRes.value.data()
      : null;

  const skillsData = rawSkills ? normalizeSkills(rawSkills) : initialSkills;
  const skillIcons =
    rawSkills && rawSkills._icons && typeof rawSkills._icons === "object"
      ? rawSkills._icons
      : {};

  let educationData = defaultEducation;
  if (educationRes.status === "fulfilled" && !educationRes.value.empty) {
    educationData = sortByOrder(
      educationRes.value.docs.map((d) => ({
        id: d.id,
        ...d.data(),
      }))
    );
  }

  let projects = [];
  let projectsStatus = "error";
  if (projectsRes.status === "fulfilled") {
    const resolvedProjects = await Promise.all(
      projectsRes.value.docs.map(async (d) => {
        const data = d.data();
        const image = await resolveAssetUrl(data.image, "");
        return {
          _id: d.id,
          id: d.id,
          ...data,
          image,
        };
      })
    );
    projects = sortProjects(resolvedProjects);
    projectsStatus = "ready";
  }

  let experience = [];
  let experienceStatus = "error";
  if (experienceRes.status === "fulfilled") {
    experience = sortByOrder(
      experienceRes.value.docs.map((d) => ({
        _id: d.id,
        id: d.id,
        ...d.data(),
      }))
    );
    experienceStatus = "ready";
  }

  return {
    configured: true,
    profile: profileData,
    skills: skillsData,
    skillIcons,
    education: educationData,
    projects,
    projectsStatus,
    experience,
    experienceStatus,
  };
}

export async function logContactMessage({ name, email, message }) {
  if (!isFirebaseConfigured || !db) return;
  try {
    await addDoc(collection(db, "messages"), {
      name,
      email,
      message,
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking fallback
  }
}

/* ============================================
   ADMIN CRUD HELPERS
   ============================================ */

export async function saveProfile(profilePayload) {
  if (!db) throw new Error("Firebase is not configured.");
  await setDoc(doc(db, "portfolio", "profile"), profilePayload, { merge: true });
}

export async function saveSkills(skillsPayload, skillIconsPayload = {}) {
  if (!db) throw new Error("Firebase is not configured.");
  await setDoc(doc(db, "portfolio", "skills"), {
    ...skillsPayload,
    _icons: skillIconsPayload,
  });
}

export async function saveProjectItem(id, payload) {
  if (!db) throw new Error("Firebase is not configured.");
  if (id) {
    await setDoc(doc(db, "projects", id), payload, { merge: true });
    return id;
  }
  const created = await addDoc(collection(db, "projects"), {
    ...payload,
    createdAt: serverTimestamp(),
  });
  return created.id;
}

export async function deleteProjectItem(id) {
  if (!db) throw new Error("Firebase is not configured.");
  await deleteDoc(doc(db, "projects", id));
}

export async function saveExperienceItem(id, payload) {
  if (!db) throw new Error("Firebase is not configured.");
  if (id) {
    await setDoc(doc(db, "experience", id), payload, { merge: true });
    return id;
  }
  const created = await addDoc(collection(db, "experience"), {
    ...payload,
    createdAt: serverTimestamp(),
  });
  return created.id;
}

export async function deleteExperienceItem(id) {
  if (!db) throw new Error("Firebase is not configured.");
  await deleteDoc(doc(db, "experience", id));
}

export async function saveEducationItem(id, payload) {
  if (!db) throw new Error("Firebase is not configured.");
  if (id) {
    await setDoc(doc(db, "education", id), payload, { merge: true });
    return id;
  }
  const created = await addDoc(collection(db, "education"), payload);
  return created.id;
}

export async function deleteEducationItem(id) {
  if (!db) throw new Error("Firebase is not configured.");
  await deleteDoc(doc(db, "education", id));
}

/* ============================================
   CONTACT EMAIL MESSAGES (ADMIN INBOX)
   ============================================ */

export function subscribeContactMessages(callback, onError) {
  if (!db) return () => {};
  const q = query(collection(db, "messages"), orderBy("createdAt", "desc"));
  return onSnapshot(
    q,
    (snapshot) => {
      callback(
        snapshot.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        }))
      );
    },
    onError
  );
}

export async function markMessageReplied(id, replyText) {
  if (!db) throw new Error("Firebase is not configured.");
  await updateDoc(doc(db, "messages", id), {
    replied: true,
    replyText,
    repliedAt: serverTimestamp(),
  });
}

export async function deleteContactMessage(id) {
  if (!db) throw new Error("Firebase is not configured.");
  await deleteDoc(doc(db, "messages", id));
}

/* ============================================
   LIVE CHAT WITH ME (VISITOR + ADMIN)
   ============================================ */

export function subscribeChatMessages(sessionId, callback, onError) {
  if (!db || !sessionId) return () => {};
  const q = query(
    collection(db, "chats", sessionId, "messages"),
    orderBy("createdAt", "asc")
  );
  return onSnapshot(
    q,
    (snapshot) => {
      callback(
        snapshot.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        }))
      );
    },
    onError
  );
}

export async function sendVisitorChatMessage({
  sessionId,
  visitorName,
  visitorEmail = "",
  text,
}) {
  if (!db) throw new Error("Firebase is not configured.");
  const cleanName = visitorName.trim().slice(0, 80);
  const cleanEmail = visitorEmail.trim().slice(0, 150);
  const cleanText = text.trim().slice(0, 2000);

  await setDoc(doc(db, "chats", sessionId), {
    visitorName: cleanName,
    visitorEmail: cleanEmail,
    lastMessage: cleanText,
    unreadByAdmin: true,
    updatedAt: serverTimestamp(),
  });

  await addDoc(collection(db, "chats", sessionId, "messages"), {
    sender: "visitor",
    text: cleanText,
    createdAt: serverTimestamp(),
  });
}

export function subscribeAllChats(callback, onError) {
  if (!db) return () => {};
  const q = query(collection(db, "chats"), orderBy("updatedAt", "desc"));
  return onSnapshot(
    q,
    (snapshot) => {
      callback(
        snapshot.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        }))
      );
    },
    onError
  );
}

export async function sendAdminChatReply({ sessionId, text }) {
  if (!db) throw new Error("Firebase is not configured.");
  const cleanText = text.trim();
  if (!cleanText) return;

  await addDoc(collection(db, "chats", sessionId, "messages"), {
    sender: "admin",
    text: cleanText,
    createdAt: serverTimestamp(),
  });

  await updateDoc(doc(db, "chats", sessionId), {
    lastMessage: `You: ${cleanText}`,
    unreadByAdmin: false,
    updatedAt: serverTimestamp(),
  });
}

export async function markChatRead(sessionId) {
  if (!db || !sessionId) return;
  await updateDoc(doc(db, "chats", sessionId), {
    unreadByAdmin: false,
  });
}

export async function deleteChatThread(sessionId) {
  if (!db || !sessionId) return;
  const msgsSnap = await getDocs(collection(db, "chats", sessionId, "messages"));
  await Promise.all(msgsSnap.docs.map((m) => deleteDoc(m.ref)));
  await deleteDoc(doc(db, "chats", sessionId));
}

/* ============================================
   MEDIA UPLOADS (CLOUDINARY & FIREBASE STORAGE)
   ============================================ */

export async function uploadToCloudinary(
  file,
  { cloudName, uploadPreset, resourceType = "auto" }
) {
  if (!cloudName || !uploadPreset) {
    throw new Error(
      "Set your Cloudinary Cloud Name and Unsigned Upload Preset in Upload Settings first."
    );
  }

  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", uploadPreset);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName.trim())}/${resourceType}/upload`,
    {
      method: "POST",
      body: formData,
    }
  );

  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.secure_url) {
    throw new Error(data.error?.message || "Cloudinary upload failed.");
  }

  return data.secure_url;
}

export async function uploadToFirebaseStorage(file, folder = "uploads") {
  if (!storage) {
    throw new Error("Firebase Storage is not configured.");
  }
  const safeName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
  const storageRef = ref(storage, `${folder}/${safeName}`);
  await uploadBytes(storageRef, file);
  return getDownloadURL(storageRef);
}

/* ============================================
   VISITOR ANALYTICS & LOGS (DAILY/MONTHLY/YEARLY)
   ============================================ */

export function getVisitDateKeys(date = new Date()) {
  const year = String(date.getFullYear());
  const month = `${year}-${String(date.getMonth() + 1).padStart(2, "0")}`;
  const day = `${month}-${String(date.getDate()).padStart(2, "0")}`;
  return { dayKey: day, monthKey: month, yearKey: year };
}

function getDeviceSummary() {
  if (typeof navigator === "undefined") return "Unknown";
  const ua = navigator.userAgent || "";
  const isMobile = /Mobile|Android|iPhone|iPad/i.test(ua);
  const os = /Windows/i.test(ua)
    ? "Windows"
    : /Mac/i.test(ua)
      ? "macOS"
      : /Android/i.test(ua)
        ? "Android"
        : /iPhone|iPad/i.test(ua)
          ? "iOS"
          : /Linux/i.test(ua)
            ? "Linux"
            : "Other";
  const browser = /Edg/i.test(ua)
    ? "Edge"
    : /Chrome/i.test(ua)
      ? "Chrome"
      : /Safari/i.test(ua)
        ? "Safari"
        : /Firefox/i.test(ua)
          ? "Firefox"
          : "Browser";
  return `${isMobile ? "Mobile" : "Desktop"} · ${os} · ${browser}`.slice(0, 100);
}

function getReferrerLabel() {
  if (typeof document === "undefined" || !document.referrer) return "Direct";
  try {
    const url = new URL(document.referrer);
    if (url.hostname === window.location.hostname) return "Direct";
    return url.hostname.slice(0, 200);
  } catch {
    return "Direct";
  }
}

export async function recordPortfolioVisit() {
  if (!isFirebaseConfigured || !db) return;
  try {
    if (sessionStorage.getItem("portfolio_visit_logged") === "1") return;
    sessionStorage.setItem("portfolio_visit_logged", "1");
  } catch {
    // Continue even if sessionStorage is restricted
  }

  const { dayKey, monthKey, yearKey } = getVisitDateKeys();
  const screenSize =
    typeof window !== "undefined"
      ? `${window.innerWidth}x${window.innerHeight}`.slice(0, 40)
      : "unknown";

  try {
    await Promise.allSettled([
      setDoc(
        doc(db, "analytics", "totals"),
        { totalViews: increment(1), lastVisitAt: serverTimestamp() },
        { merge: true }
      ),
      setDoc(
        doc(db, "analytics", "daily", "days", dayKey),
        { key: dayKey, count: increment(1), updatedAt: serverTimestamp() },
        { merge: true }
      ),
      setDoc(
        doc(db, "analytics", "monthly", "months", monthKey),
        { key: monthKey, count: increment(1), updatedAt: serverTimestamp() },
        { merge: true }
      ),
      setDoc(
        doc(db, "analytics", "yearly", "years", yearKey),
        { key: yearKey, count: increment(1), updatedAt: serverTimestamp() },
        { merge: true }
      ),
      addDoc(collection(db, "visitLogs"), {
        dayKey,
        monthKey,
        yearKey,
        referrer: getReferrerLabel(),
        device: getDeviceSummary(),
        screen: screenSize,
        createdAt: serverTimestamp(),
      }),
    ]);
  } catch {
    // Non-blocking analytics
  }
}

export async function fetchAnalyticsData() {
  if (!db) throw new Error("Firebase is not configured.");
  const { dayKey, monthKey, yearKey } = getVisitDateKeys();

  const [totalsSnap, dailySnap, monthlySnap, yearlySnap, logsSnap] =
    await Promise.all([
      getDoc(doc(db, "analytics", "totals")),
      getDocs(
        query(collection(db, "analytics", "daily", "days"), orderBy("key", "desc"), limit(30))
      ),
      getDocs(
        query(collection(db, "analytics", "monthly", "months"), orderBy("key", "desc"), limit(12))
      ),
      getDocs(
        query(collection(db, "analytics", "yearly", "years"), orderBy("key", "desc"), limit(10))
      ),
      getDocs(query(collection(db, "visitLogs"), orderBy("createdAt", "desc"), limit(50))),
    ]);

  const daily = dailySnap.docs.map((d) => d.data());
  const monthly = monthlySnap.docs.map((d) => d.data());
  const yearly = yearlySnap.docs.map((d) => d.data());
  const logs = logsSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

  const totalViews = totalsSnap.exists() ? totalsSnap.data().totalViews || 0 : 0;
  const todayViews = daily.find((d) => d.key === dayKey)?.count || 0;
  const monthViews = monthly.find((m) => m.key === monthKey)?.count || 0;
  const yearViews = yearly.find((y) => y.key === yearKey)?.count || 0;

  return {
    summary: {
      todayViews,
      monthViews,
      yearViews,
      totalViews,
      dayKey,
      monthKey,
      yearKey,
    },
    daily,
    monthly,
    yearly,
    logs,
  };
}

export async function clearVisitLogs() {
  if (!db) return;
  const snap = await getDocs(query(collection(db, "visitLogs"), limit(100)));
  await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
}
