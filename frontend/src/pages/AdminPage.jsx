import { useEffect, useMemo, useRef, useState } from "react";
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import {
  BarChart3,
  Briefcase,
  CheckCircle2,
  Code2,
  ExternalLink,
  FolderGit2,
  GraduationCap,
  Inbox,
  Lock,
  LogOut,
  Mail,
  MessageCircle,
  Moon,
  Plus,
  RefreshCw,
  Send,
  Settings,
  Sun,
  Trash2,
  Upload,
  User,
} from "lucide-react";
import { usePortfolio } from "../context/PortfolioContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import {
  SKILL_ICON_OPTIONS,
  getSkillIconComponent,
  inferSkillIconId,
} from "../data/skillIcons.js";
import { ADMIN_EMAIL, auth, isFirebaseConfigured } from "../firebase/config.js";
import {
  clearVisitLogs,
  deleteChatThread,
  deleteContactMessage,
  deleteEducationItem,
  deleteExperienceItem,
  deleteProjectItem,
  fetchAnalyticsData,
  markChatRead,
  markMessageReplied,
  saveEducationItem,
  saveExperienceItem,
  saveProfile,
  saveProjectItem,
  saveSkills,
  sendAdminChatReply,
  subscribeAllChats,
  subscribeChatMessages,
  subscribeContactMessages,
  uploadToCloudinary,
  uploadToFirebaseStorage,
} from "../firebase/portfolioService.js";
import "./AdminPage.css";

const CLOUDINARY_CLOUD_KEY = "barath_admin_cloudinary_cloud";
const CLOUDINARY_PRESET_KEY = "barath_admin_cloudinary_preset";

function formatTimestamp(ts) {
  if (!ts) return "";
  try {
    const date = typeof ts.toDate === "function" ? ts.toDate() : new Date(ts);
    return date.toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

function AssetUploadControls({
  accept,
  folder,
  resourceType = "auto",
  cloudinaryConfig,
  onUploaded,
  onError,
}) {
  const cloudInputRef = useRef(null);
  const storageInputRef = useRef(null);
  const [uploading, setUploading] = useState("");

  const handleUpload = async (file, provider) => {
    if (!file) return;
    setUploading(provider);
    try {
      const url =
        provider === "cloudinary"
          ? await uploadToCloudinary(file, {
              ...cloudinaryConfig,
              resourceType,
            })
          : await uploadToFirebaseStorage(file, folder);
      onUploaded(url, provider);
    } catch (err) {
      onError(err?.message || "Upload failed.");
    } finally {
      setUploading("");
    }
  };

  return (
    <div className="admin-upload-btns">
      <input
        ref={cloudInputRef}
        type="file"
        accept={accept}
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          void handleUpload(file, "cloudinary");
        }}
      />
      <button
        type="button"
        className="admin-btn admin-btn-ghost admin-btn-sm"
        disabled={Boolean(uploading)}
        onClick={() => cloudInputRef.current?.click()}
      >
        <Upload size={14} />
        {uploading === "cloudinary" ? "Uploading..." : "Cloudinary Upload"}
      </button>

      <input
        ref={storageInputRef}
        type="file"
        accept={accept}
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          void handleUpload(file, "storage");
        }}
      />
      <button
        type="button"
        className="admin-btn admin-btn-ghost admin-btn-sm"
        disabled={Boolean(uploading)}
        onClick={() => storageInputRef.current?.click()}
      >
        <Upload size={14} />
        {uploading === "storage" ? "Uploading..." : "Firebase Storage"}
      </button>
    </div>
  );
}

export default function AdminPage() {
  const {
    profile,
    skills,
    skillIcons,
    education,
    projects,
    experience,
    refreshPortfolio,
  } = usePortfolio();
  const { theme, toggleTheme } = useTheme();

  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [loginEmail, setLoginEmail] = useState(ADMIN_EMAIL);
  const [loginPassword, setLoginPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState("profile");
  const [toast, setToast] = useState(null);

  const [cloudinaryConfig, setCloudinaryConfig] = useState(() => {
    try {
      return {
        cloudName:
          localStorage.getItem(CLOUDINARY_CLOUD_KEY) ||
          import.meta.env.VITE_CLOUDINARY_CLOUD_NAME ||
          "",
        uploadPreset:
          localStorage.getItem(CLOUDINARY_PRESET_KEY) ||
          import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET ||
          "",
      };
    } catch {
      return {
        cloudName: import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || "",
        uploadPreset: import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || "",
      };
    }
  });

  // Profile form
  const [profileForm, setProfileForm] = useState({
    name: "",
    firstName: "",
    lastName: "",
    fullName: "",
    role: "",
    heroRole: "",
    navbarRole: "",
    heroDescription: "",
    available: true,
    email: "",
    phone: "",
    location: "",
    github: "",
    linkedin: "",
    leetcode: "",
    instagram: "",
    cvUrl: "",
    resumeImage: "",
    photo: "",
    aboutPhoto: "",
    aboutText: "",
  });
  const [savingProfile, setSavingProfile] = useState(false);

  // Skills form
  const [skillsForm, setSkillsForm] = useState({});
  const [skillIconsForm, setSkillIconsForm] = useState({});
  const [newSkillInputs, setNewSkillInputs] = useState({});
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryIcon, setNewCategoryIcon] = useState("brain");
  const [savingSkills, setSavingSkills] = useState(false);

  // Analytics & Visitor Logs
  const [analytics, setAnalytics] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsPeriod, setAnalyticsPeriod] = useState("daily");

  // Projects form
  const [editingProjectId, setEditingProjectId] = useState(null);
  const [projectForm, setProjectForm] = useState({
    title: "",
    description: "",
    image: "",
    imageFit: "contain",
    tagsText: "",
    githubLink: "",
    liveLink: "",
    featured: false,
    order: 1,
  });
  const [savingProject, setSavingProject] = useState(false);

  // Experience form
  const [editingExpId, setEditingExpId] = useState(null);
  const [expForm, setExpForm] = useState({
    role: "",
    organization: "",
    description: "",
    startDate: "",
    endDate: "",
    current: false,
    order: 1,
  });
  const [savingExp, setSavingExp] = useState(false);

  // Education form
  const [editingEduId, setEditingEduId] = useState(null);
  const [eduForm, setEduForm] = useState({
    degree: "",
    field: "",
    institution: "",
    location: "",
    duration: "",
    order: 1,
  });
  const [savingEdu, setSavingEdu] = useState(false);

  // Email Messages Inbox
  const [messages, setMessages] = useState([]);
  const [replyingTo, setReplyingTo] = useState(null);
  const [replySubject, setReplySubject] = useState("");
  const [replyBody, setReplyBody] = useState("");
  const [sendingReply, setSendingReply] = useState(false);

  // Live Chats Inbox
  const [chats, setChats] = useState([]);
  const [selectedChatId, setSelectedChatId] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatReplyText, setChatReplyText] = useState("");
  const [sendingChatReply, setSendingChatReply] = useState(false);
  const chatEndRef = useRef(null);

  const showToast = (type, message) => {
    setToast({ type, message });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4000);
  };

  useEffect(() => {
    if (!auth) {
      setAuthReady(true);
      return undefined;
    }
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        const email = (currentUser.email || "").trim().toLowerCase();
        if (email !== ADMIN_EMAIL) {
          await signOut(auth);
          setUser(null);
          setAuthError(`Unauthorized account (${email}). Only ${ADMIN_EMAIL} is allowed.`);
        } else {
          setUser(currentUser);
          setAuthError("");
        }
      } else {
        setUser(null);
      }
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    setProfileForm({
      name: profile.name || "",
      firstName: profile.firstName || "BARATH",
      lastName: profile.lastName || "RAM",
      fullName: profile.fullName || "",
      role: profile.role || "",
      heroRole: profile.heroRole || "",
      navbarRole: profile.navbarRole || "Full Stack & AI Developer",
      heroDescription: profile.heroDescription || "",
      available: profile.available !== false,
      email: profile.email || "",
      phone: profile.phone || "",
      location: profile.location || "",
      github: profile.socials?.github || "",
      linkedin: profile.socials?.linkedin || "",
      leetcode: profile.socials?.leetcode || "",
      instagram: profile.socials?.instagram || "",
      cvUrl: profile.cvUrl || profile.resume || "/cv.pdf",
      resumeImage: profile.resumeImage || "",
      photo: profile.photo || "/profile.jpg",
      aboutPhoto: profile.aboutPhoto || "/about-portrait.png",
      aboutText: Array.isArray(profile.about) ? profile.about.join("\n\n") : "",
    });
  }, [profile]);

  useEffect(() => {
    const next = {};
    for (const [key, list] of Object.entries(skills || {})) {
      if (Array.isArray(list)) {
        next[key] = list.map((s) => (typeof s === "string" ? s : s.name)).filter(Boolean);
      }
    }
    setSkillsForm(next);
    setSkillIconsForm(skillIcons || {});
  }, [skills, skillIcons]);

  const loadAnalytics = async () => {
    setAnalyticsLoading(true);
    try {
      const data = await fetchAnalyticsData();
      setAnalytics(data);
    } catch (err) {
      showToast("error", err?.message || "Failed to load analytics.");
    } finally {
      setAnalyticsLoading(false);
    }
  };

  useEffect(() => {
    if (user && activeTab === "analytics") {
      void loadAnalytics();
    }
  }, [user, activeTab]);

  useEffect(() => {
    if (!user) return undefined;
    const unsubMessages = subscribeContactMessages(
      (list) => setMessages(list),
      () => {}
    );
    const unsubChats = subscribeAllChats(
      (list) => setChats(list),
      () => {}
    );
    return () => {
      unsubMessages();
      unsubChats();
    };
  }, [user]);

  useEffect(() => {
    if (!user || !selectedChatId) {
      setChatMessages([]);
      return undefined;
    }
    void markChatRead(selectedChatId).catch(() => {});
    const unsub = subscribeChatMessages(
      selectedChatId,
      (list) => setChatMessages(list),
      () => {}
    );
    return () => unsub();
  }, [user, selectedChatId]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  const unreadMessagesCount = useMemo(
    () => messages.filter((m) => !m.replied).length,
    [messages]
  );

  const unreadChatsCount = useMemo(
    () => chats.filter((c) => c.unreadByAdmin).length,
    [chats]
  );

  const selectedChat = useMemo(
    () => chats.find((c) => c.id === selectedChatId) || null,
    [chats, selectedChatId]
  );

  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    if (!auth) return;
    setLoggingIn(true);
    setAuthError("");
    try {
      await signInWithEmailAndPassword(auth, loginEmail.trim(), loginPassword);
      setLoginPassword("");
    } catch (err) {
      setAuthError(err?.message || "Invalid email or password.");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (!auth) return;
    setLoggingIn(true);
    setAuthError("");
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (err) {
      setAuthError(err?.message || "Google sign-in failed.");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    if (auth) await signOut(auth);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const aboutArray = profileForm.aboutText
        .split(/\n{2,}|\n/)
        .map((p) => p.trim())
        .filter(Boolean);

      await saveProfile({
        name: profileForm.name.trim(),
        firstName: profileForm.firstName.trim(),
        lastName: profileForm.lastName.trim(),
        fullName: profileForm.fullName.trim(),
        role: profileForm.role.trim(),
        heroRole: profileForm.heroRole.trim(),
        navbarRole: profileForm.navbarRole.trim(),
        heroDescription: profileForm.heroDescription.trim(),
        available: Boolean(profileForm.available),
        email: profileForm.email.trim(),
        phone: profileForm.phone.trim(),
        location: profileForm.location.trim(),
        github: profileForm.github.trim(),
        linkedin: profileForm.linkedin.trim(),
        leetcode: profileForm.leetcode.trim(),
        instagram: profileForm.instagram.trim(),
        cvUrl: profileForm.cvUrl.trim(),
        resumeImage: profileForm.resumeImage.trim(),
        photo: profileForm.photo.trim(),
        aboutPhoto: profileForm.aboutPhoto.trim(),
        about: aboutArray,
      });
      await refreshPortfolio();
      showToast("success", "Profile, links, and Resume updated in Firebase.");
    } catch (err) {
      showToast("error", err?.message || "Failed to save profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  const persistSkills = async (nextSkills, nextIcons, successMessage) => {
    setSavingSkills(true);
    try {
      await saveSkills(nextSkills, nextIcons);
      await refreshPortfolio();
      showToast("success", successMessage);
    } catch (err) {
      showToast("error", err?.message || "Failed to update skills.");
    } finally {
      setSavingSkills(false);
    }
  };

  const handleAddSkill = async (category) => {
    const val = (newSkillInputs[category] || "").trim();
    if (!val) return;
    const currentList = skillsForm[category] || [];
    if (currentList.includes(val)) {
      setNewSkillInputs((prev) => ({ ...prev, [category]: "" }));
      return;
    }
    const next = {
      ...skillsForm,
      [category]: [...currentList, val],
    };
    setSkillsForm(next);
    setNewSkillInputs((prev) => ({ ...prev, [category]: "" }));
    await persistSkills(next, skillIconsForm, `Added "${val}" to ${category}.`);
  };

  const handleRemoveSkill = async (category, item) => {
    const next = {
      ...skillsForm,
      [category]: (skillsForm[category] || []).filter((s) => s !== item),
    };
    setSkillsForm(next);
    await persistSkills(next, skillIconsForm, `Removed "${item}".`);
  };

  const handleAddSkillCategory = async (e) => {
    e.preventDefault();
    const raw = newCategoryName.trim();
    if (!raw) return;
    const slug = raw
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "");
    if (!slug || slug in skillsForm) {
      showToast("error", "Category already exists or is invalid.");
      return;
    }
    const next = {
      ...skillsForm,
      [slug]: [],
    };
    const nextIcons = {
      ...skillIconsForm,
      [slug]: newCategoryIcon || inferSkillIconId(slug),
    };
    setSkillsForm(next);
    setSkillIconsForm(nextIcons);
    setNewCategoryName("");
    await persistSkills(next, nextIcons, `Created "${raw}" skill category.`);
  };

  const handleChangeCategoryIcon = async (category, iconValue) => {
    const nextIcons = {
      ...skillIconsForm,
      [category]: iconValue,
    };
    setSkillIconsForm(nextIcons);
    await persistSkills(skillsForm, nextIcons, `Updated icon for ${category}.`);
  };

  const handleRemoveSkillCategory = async (category) => {
    if (!window.confirm(`Remove the "${category}" skill category?`)) return;
    const next = { ...skillsForm };
    delete next[category];
    const nextIcons = { ...skillIconsForm };
    delete nextIcons[category];
    setSkillsForm(next);
    setSkillIconsForm(nextIcons);
    await persistSkills(next, nextIcons, `Removed "${category}" category.`);
  };

  const handleSaveSkills = async () => {
    await persistSkills(skillsForm, skillIconsForm, "Skills updated in Firebase.");
  };

  const resetProjectForm = () => {
    setEditingProjectId(null);
    setProjectForm({
      title: "",
      description: "",
      image: "",
      imageFit: "contain",
      tagsText: "",
      githubLink: "",
      liveLink: "",
      featured: false,
      order: projects.length + 1,
    });
  };

  const handleSaveProject = async (e) => {
    e.preventDefault();
    setSavingProject(true);
    try {
      const tags = projectForm.tagsText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      await saveProjectItem(editingProjectId, {
        title: projectForm.title.trim(),
        description: projectForm.description.trim(),
        image: projectForm.image.trim(),
        imageFit: projectForm.imageFit || "contain",
        tags,
        githubLink: projectForm.githubLink.trim(),
        liveLink: projectForm.liveLink.trim(),
        featured: Boolean(projectForm.featured),
        order: Number(projectForm.order) || 1,
      });
      await refreshPortfolio();
      resetProjectForm();
      showToast("success", "Project saved.");
    } catch (err) {
      showToast("error", err?.message || "Failed to save project.");
    } finally {
      setSavingProject(false);
    }
  };

  const handleDeleteProject = async (id) => {
    if (!window.confirm("Delete this project?")) return;
    try {
      await deleteProjectItem(id);
      await refreshPortfolio();
      if (editingProjectId === id) resetProjectForm();
      showToast("success", "Project deleted.");
    } catch (err) {
      showToast("error", err?.message || "Failed to delete project.");
    }
  };

  const resetExpForm = () => {
    setEditingExpId(null);
    setExpForm({
      role: "",
      organization: "",
      description: "",
      startDate: "",
      endDate: "",
      current: false,
      order: experience.length + 1,
    });
  };

  const handleSaveExp = async (e) => {
    e.preventDefault();
    setSavingExp(true);
    try {
      await saveExperienceItem(editingExpId, {
        role: expForm.role.trim(),
        organization: expForm.organization.trim(),
        description: expForm.description.trim(),
        startDate: expForm.startDate.trim(),
        endDate: expForm.current ? "Present" : expForm.endDate.trim(),
        current: Boolean(expForm.current),
        order: Number(expForm.order) || 1,
      });
      await refreshPortfolio();
      resetExpForm();
      showToast("success", "Experience saved.");
    } catch (err) {
      showToast("error", err?.message || "Failed to save experience.");
    } finally {
      setSavingExp(false);
    }
  };

  const handleDeleteExp = async (id) => {
    if (!window.confirm("Delete this experience entry?")) return;
    try {
      await deleteExperienceItem(id);
      await refreshPortfolio();
      if (editingExpId === id) resetExpForm();
      showToast("success", "Experience deleted.");
    } catch (err) {
      showToast("error", err?.message || "Failed to delete experience.");
    }
  };

  const resetEduForm = () => {
    setEditingEduId(null);
    setEduForm({
      degree: "",
      field: "",
      institution: "",
      location: "",
      duration: "",
      order: education.length + 1,
    });
  };

  const handleSaveEdu = async (e) => {
    e.preventDefault();
    setSavingEdu(true);
    try {
      await saveEducationItem(editingEduId, {
        degree: eduForm.degree.trim(),
        field: eduForm.field.trim(),
        institution: eduForm.institution.trim(),
        location: eduForm.location.trim(),
        duration: eduForm.duration.trim(),
        order: Number(eduForm.order) || 1,
      });
      await refreshPortfolio();
      resetEduForm();
      showToast("success", "Education saved.");
    } catch (err) {
      showToast("error", err?.message || "Failed to save education.");
    } finally {
      setSavingEdu(false);
    }
  };

  const handleDeleteEdu = async (id) => {
    if (!window.confirm("Delete this education entry?")) return;
    try {
      await deleteEducationItem(id);
      await refreshPortfolio();
      if (editingEduId === id) resetEduForm();
      showToast("success", "Education deleted.");
    } catch (err) {
      showToast("error", err?.message || "Failed to delete education.");
    }
  };

  const openEmailReply = (msg) => {
    setReplyingTo(msg);
    setReplySubject(`Re: Your message on ${profile.fullName}'s Portfolio`);
    setReplyBody("");
  };

  const handleSendEmailReply = async (e) => {
    e.preventDefault();
    if (!replyingTo || !replyBody.trim() || !auth?.currentUser) return;
    setSendingReply(true);
    try {
      const token = await auth.currentUser.getIdToken();
      const apiBase = (
        import.meta.env.VITE_API_URL || "http://localhost:5000/api"
      ).replace(/\/+$/, "");

      const response = await fetch(`${apiBase}/contact/reply`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          to: replyingTo.email,
          recipientName: replyingTo.name,
          subject: replySubject.trim(),
          replyMessage: replyBody.trim(),
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.message || "Failed to send email reply.");
      }

      await markMessageReplied(replyingTo.id, replyBody.trim());
      setReplyingTo(null);
      setReplyBody("");
      showToast("success", `Reply emailed to ${replyingTo.email}.`);
    } catch (err) {
      showToast("error", err?.message || "Failed to send reply.");
    } finally {
      setSendingReply(false);
    }
  };

  const handleSendChatReply = async (e) => {
    e.preventDefault();
    if (!selectedChatId || !chatReplyText.trim()) return;
    setSendingChatReply(true);
    try {
      const text = chatReplyText.trim();
      setChatReplyText("");
      await sendAdminChatReply({ sessionId: selectedChatId, text });
    } catch (err) {
      showToast("error", err?.message || "Failed to send chat reply.");
    } finally {
      setSendingChatReply(false);
    }
  };

  const handleSaveCloudinarySettings = (e) => {
    e.preventDefault();
    try {
      localStorage.setItem(CLOUDINARY_CLOUD_KEY, cloudinaryConfig.cloudName.trim());
      localStorage.setItem(
        CLOUDINARY_PRESET_KEY,
        cloudinaryConfig.uploadPreset.trim()
      );
      showToast("success", "Cloudinary upload settings saved in this browser.");
    } catch {
      showToast("error", "Could not save settings to localStorage.");
    }
  };

  if (!isFirebaseConfigured) {
    return (
      <div className="admin-shell">
        <div className="admin-login-card glass">
          <Lock size={28} className="admin-lock-icon" />
          <h1>Firebase Not Configured</h1>
          <p>Add your Firebase Web App credentials to <code>frontend/.env</code> first.</p>
          <a href="/" className="admin-btn admin-btn-primary">
            Back to Portfolio
          </a>
        </div>
      </div>
    );
  }

  if (!authReady) {
    return (
      <div className="admin-shell">
        <div className="admin-login-card glass">
          <p>Checking session...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="admin-shell">
        <div className="admin-login-topbar">
          <a href="/" className="admin-btn admin-btn-ghost admin-btn-sm">
            <ExternalLink size={14} /> View Portfolio
          </a>
          <button
            type="button"
            className="admin-icon-btn"
            onClick={toggleTheme}
            aria-label="Toggle theme"
          >
            {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>

        <div className="admin-login-card glass">
          <div className="admin-lock-badge">
            <Lock size={22} />
          </div>
          <h1>Portfolio Admin</h1>
          <p className="admin-muted">
            Sign in with <strong>{ADMIN_EMAIL}</strong> to manage content, uploads, emails, and live chats.
          </p>

          <form onSubmit={handlePasswordLogin} className="admin-form-stack">
            <label>
              Admin Email
              <input
                type="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                required
              />
            </label>
            <label>
              Password
              <input
                type="password"
                placeholder="Enter your Firebase password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                required
              />
            </label>
            <button
              type="submit"
              className="admin-btn admin-btn-primary"
              disabled={loggingIn}
            >
              {loggingIn ? "Signing in..." : "Sign In with Email"}
            </button>
          </form>

          <div className="admin-divider">
            <span>or</span>
          </div>

          <button
            type="button"
            className="admin-btn admin-btn-ghost"
            onClick={handleGoogleLogin}
            disabled={loggingIn}
          >
            Continue with Google
          </button>

          {authError && <p className="admin-error-text">{authError}</p>}
        </div>
      </div>
    );
  }

  const TABS = [
    { id: "analytics", label: "Analytics & Logs", icon: BarChart3 },
    { id: "profile", label: "Profile & Resume", icon: User },
    { id: "projects", label: "Projects", icon: FolderGit2 },
    { id: "experience", label: "Experience", icon: Briefcase },
    { id: "skills", label: "Skills & Edu", icon: Code2 },
    {
      id: "emails",
      label: "Email Inbox",
      icon: Inbox,
      badge: unreadMessagesCount,
    },
    {
      id: "chats",
      label: "Live Chats",
      icon: MessageCircle,
      badge: unreadChatsCount,
    },
    { id: "settings", label: "Upload Settings", icon: Settings },
  ];

  return (
    <div className="admin-dashboard">
      {toast && (
        <div className={`admin-toast ${toast.type === "error" ? "is-error" : "is-success"}`}>
          {toast.message}
        </div>
      )}

      <header className="admin-topbar">
        <div className="admin-topbar-left">
          <span className="admin-brand">
            <span className="admin-brand-accent">BARATH</span>RAM ADMIN
          </span>
          <span className="admin-user-pill">{user.email}</span>
        </div>

        <div className="admin-topbar-actions">
          <a href="/" className="admin-btn admin-btn-ghost admin-btn-sm">
            <ExternalLink size={14} /> View Site
          </a>
          <button
            type="button"
            className="admin-icon-btn"
            onClick={toggleTheme}
            aria-label="Toggle theme"
          >
            {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
          </button>
          <button
            type="button"
            className="admin-btn admin-btn-ghost admin-btn-sm"
            onClick={handleLogout}
          >
            <LogOut size={14} /> Logout
          </button>
        </div>
      </header>

      <div className="admin-layout">
        <aside className="admin-sidebar glass">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                type="button"
                key={tab.id}
                className={`admin-nav-item ${activeTab === tab.id ? "active" : ""}`}
                onClick={() => setActiveTab(tab.id)}
              >
                <span className="admin-nav-label">
                  <Icon size={16} />
                  <span>{tab.label}</span>
                </span>
                {tab.badge > 0 && <span className="admin-badge">{tab.badge}</span>}
              </button>
            );
          })}
        </aside>

        <main className="admin-main">
          {/* ANALYTICS & VISITOR LOGS TAB */}
          {activeTab === "analytics" && (
            <div className="admin-stack">
              <section className="admin-card glass">
                <div className="admin-card-head">
                  <div>
                    <h2>Visitor Analytics</h2>
                    <p>Track how many visitors view your portfolio daily, monthly, and yearly.</p>
                  </div>
                  <button
                    type="button"
                    className="admin-btn admin-btn-ghost admin-btn-sm"
                    onClick={loadAnalytics}
                    disabled={analyticsLoading}
                  >
                    <RefreshCw size={14} />
                    {analyticsLoading ? "Refreshing..." : "Refresh"}
                  </button>
                </div>

                <div className="admin-kpi-grid">
                  <div className="admin-kpi-card">
                    <span>Today ({analytics?.summary?.dayKey || "Today"})</span>
                    <strong>{analytics?.summary?.todayViews ?? 0}</strong>
                  </div>
                  <div className="admin-kpi-card">
                    <span>This Month ({analytics?.summary?.monthKey || "Month"})</span>
                    <strong>{analytics?.summary?.monthViews ?? 0}</strong>
                  </div>
                  <div className="admin-kpi-card">
                    <span>This Year ({analytics?.summary?.yearKey || "Year"})</span>
                    <strong>{analytics?.summary?.yearViews ?? 0}</strong>
                  </div>
                  <div className="admin-kpi-card">
                    <span>All-Time Views</span>
                    <strong>{analytics?.summary?.totalViews ?? 0}</strong>
                  </div>
                </div>

                <div className="admin-period-tabs">
                  {[
                    { id: "daily", label: "Daily (Last 30 Days)" },
                    { id: "monthly", label: "Monthly (Last 12 Months)" },
                    { id: "yearly", label: "Yearly" },
                  ].map((period) => (
                    <button
                      type="button"
                      key={period.id}
                      className={`admin-btn admin-btn-sm ${
                        analyticsPeriod === period.id
                          ? "admin-btn-primary"
                          : "admin-btn-ghost"
                      }`}
                      onClick={() => setAnalyticsPeriod(period.id)}
                    >
                      {period.label}
                    </button>
                  ))}
                </div>

                {(() => {
                  const series = analytics?.[analyticsPeriod] || [];
                  const maxCount = Math.max(1, ...series.map((s) => s.count || 0));
                  if (series.length === 0) {
                    return (
                      <p className="admin-muted" style={{ marginTop: 14 }}>
                        No {analyticsPeriod} visitor records yet. Visit the main portfolio page to record your first visit.
                      </p>
                    );
                  }
                  return (
                    <div className="admin-chart-list">
                      {series.map((row) => (
                        <div className="admin-chart-row" key={row.key}>
                          <span className="admin-chart-label">{row.key}</span>
                          <div className="admin-chart-bar-track">
                            <div
                              className="admin-chart-bar-fill"
                              style={{
                                width: `${Math.max(4, Math.round(((row.count || 0) / maxCount) * 100))}%`,
                              }}
                            />
                          </div>
                          <strong className="admin-chart-val">{row.count || 0}</strong>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </section>

              <section className="admin-card glass">
                <div className="admin-card-head">
                  <div>
                    <h3>Recent Visitor Logs ({analytics?.logs?.length || 0})</h3>
                    <p>Latest 50 visits with time, device, screen size, and traffic source.</p>
                  </div>
                  {(analytics?.logs?.length || 0) > 0 && (
                    <button
                      type="button"
                      className="admin-btn admin-btn-danger admin-btn-sm"
                      onClick={async () => {
                        if (!window.confirm("Clear recent visitor logs? (Daily/Monthly/Yearly totals are kept.)")) return;
                        await clearVisitLogs();
                        await loadAnalytics();
                        showToast("success", "Recent visitor logs cleared.");
                      }}
                    >
                      <Trash2 size={14} /> Clear Logs
                    </button>
                  )}
                </div>

                {(analytics?.logs?.length || 0) === 0 ? (
                  <p className="admin-muted">No visitor logs yet.</p>
                ) : (
                  <div className="admin-logs-wrap">
                    <table className="admin-logs-table">
                      <thead>
                        <tr>
                          <th>Time</th>
                          <th>Device &amp; Browser</th>
                          <th>Screen</th>
                          <th>Source</th>
                        </tr>
                      </thead>
                      <tbody>
                        {analytics.logs.map((log) => (
                          <tr key={log.id}>
                            <td>{formatTimestamp(log.createdAt) || log.dayKey}</td>
                            <td>{log.device}</td>
                            <td>{log.screen}</td>
                            <td>{log.referrer || "Direct"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          )}

          {/* PROFILE & RESUME TAB */}
          {activeTab === "profile" && (
            <section className="admin-card glass">
              <div className="admin-card-head">
                <div>
                  <h2>Profile, Links, Resume &amp; About Me</h2>
                  <p>Changes update your live portfolio immediately.</p>
                </div>
              </div>

              <form onSubmit={handleSaveProfile} className="admin-form-grid">
                <label>
                  First Name (Purple)
                  <input
                    type="text"
                    value={profileForm.firstName}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, firstName: e.target.value })
                    }
                  />
                </label>
                <label>
                  Last Name
                  <input
                    type="text"
                    value={profileForm.lastName}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, lastName: e.target.value })
                    }
                  />
                </label>
                <label>
                  Full Name
                  <input
                    type="text"
                    value={profileForm.fullName}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, fullName: e.target.value })
                    }
                  />
                </label>
                <label>
                  Hero Typing Role
                  <input
                    type="text"
                    value={profileForm.heroRole}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, heroRole: e.target.value })
                    }
                  />
                </label>
                <label className="span-2">
                  Hero Description
                  <textarea
                    rows={3}
                    value={profileForm.heroDescription}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        heroDescription: e.target.value,
                      })
                    }
                  />
                </label>

                <label>
                  Contact Email
                  <input
                    type="email"
                    value={profileForm.email}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, email: e.target.value })
                    }
                  />
                </label>
                <label>
                  Phone
                  <input
                    type="text"
                    value={profileForm.phone}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, phone: e.target.value })
                    }
                  />
                </label>
                <label>
                  Location
                  <input
                    type="text"
                    value={profileForm.location}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, location: e.target.value })
                    }
                  />
                </label>
                <label className="admin-checkbox">
                  <input
                    type="checkbox"
                    checked={profileForm.available}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, available: e.target.checked })
                    }
                  />
                  <span>Show &ldquo;Available for work&rdquo; badge</span>
                </label>

                <label>
                  GitHub URL
                  <input
                    type="url"
                    value={profileForm.github}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, github: e.target.value })
                    }
                  />
                </label>
                <label>
                  LinkedIn URL
                  <input
                    type="url"
                    value={profileForm.linkedin}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, linkedin: e.target.value })
                    }
                  />
                </label>
                <label>
                  LeetCode URL
                  <input
                    type="url"
                    placeholder="https://leetcode.com/u/your-username/"
                    value={profileForm.leetcode}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, leetcode: e.target.value })
                    }
                  />
                </label>
                <label>
                  Instagram URL (optional)
                  <input
                    type="text"
                    value={profileForm.instagram}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, instagram: e.target.value })
                    }
                  />
                </label>

                <div className="span-2 admin-asset-field">
                  <label>
                    Resume PDF URL (or Picture)
                    <input
                      type="text"
                      value={profileForm.cvUrl}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, cvUrl: e.target.value })
                      }
                    />
                  </label>
                  <AssetUploadControls
                    accept=".pdf,application/pdf,image/*"
                    folder="cv"
                    resourceType="auto"
                    cloudinaryConfig={cloudinaryConfig}
                    onUploaded={(url, provider) => {
                      setProfileForm((prev) => ({ ...prev, cvUrl: url }));
                      showToast("success", `Resume uploaded via ${provider}. Click Save Changes.`);
                    }}
                    onError={(msg) => showToast("error", msg)}
                  />
                </div>

                <div className="span-2 admin-asset-field">
                  <label>
                    Resume Preview Image (Optional PNG/JPG — instant view on all devices)
                    <input
                      type="text"
                      placeholder="Optional PNG/JPG image URL of your resume"
                      value={profileForm.resumeImage}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, resumeImage: e.target.value })
                      }
                    />
                  </label>
                  <AssetUploadControls
                    accept="image/*"
                    folder="cv-preview"
                    resourceType="image"
                    cloudinaryConfig={cloudinaryConfig}
                    onUploaded={(url, provider) => {
                      setProfileForm((prev) => ({ ...prev, resumeImage: url }));
                      showToast("success", `Resume preview image uploaded via ${provider}. Click Save Changes.`);
                    }}
                    onError={(msg) => showToast("error", msg)}
                  />
                </div>

                <div className="span-2 admin-asset-field">
                  <label>
                    About Section Portrait PNG URL
                    <input
                      type="text"
                      value={profileForm.aboutPhoto}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, aboutPhoto: e.target.value })
                      }
                    />
                  </label>
                  <AssetUploadControls
                    accept="image/*"
                    folder="portraits"
                    resourceType="image"
                    cloudinaryConfig={cloudinaryConfig}
                    onUploaded={(url, provider) => {
                      setProfileForm((prev) => ({ ...prev, aboutPhoto: url }));
                      showToast("success", `Portrait uploaded via ${provider}. Click Save Changes.`);
                    }}
                    onError={(msg) => showToast("error", msg)}
                  />
                </div>

                <div className="span-2 admin-asset-field">
                  <label>
                    Sidebar / Avatar Photo URL
                    <input
                      type="text"
                      value={profileForm.photo}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, photo: e.target.value })
                      }
                    />
                  </label>
                  <AssetUploadControls
                    accept="image/*"
                    folder="avatars"
                    resourceType="image"
                    cloudinaryConfig={cloudinaryConfig}
                    onUploaded={(url, provider) => {
                      setProfileForm((prev) => ({ ...prev, photo: url }));
                      showToast("success", `Photo uploaded via ${provider}. Click Save Changes.`);
                    }}
                    onError={(msg) => showToast("error", msg)}
                  />
                </div>

                <label className="span-2">
                  About Me Paragraphs (separate paragraphs with a blank line)
                  <textarea
                    rows={6}
                    value={profileForm.aboutText}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, aboutText: e.target.value })
                    }
                  />
                </label>

                <div className="span-2 admin-form-actions">
                  <button
                    type="submit"
                    className="admin-btn admin-btn-primary"
                    disabled={savingProfile}
                  >
                    {savingProfile ? "Saving..." : "Save Profile Changes"}
                  </button>
                </div>
              </form>
            </section>
          )}

          {/* PROJECTS TAB */}
          {activeTab === "projects" && (
            <div className="admin-stack">
              <section className="admin-card glass">
                <div className="admin-card-head">
                  <div>
                    <h2>{editingProjectId ? "Edit Project" : "Add New Project"}</h2>
                    <p>Upload screenshots via Cloudinary/Storage — images auto-fit responsively without cropping.</p>
                  </div>
                  {editingProjectId && (
                    <button
                      type="button"
                      className="admin-btn admin-btn-ghost admin-btn-sm"
                      onClick={resetProjectForm}
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>

                <form onSubmit={handleSaveProject} className="admin-form-grid">
                  <label>
                    Project Title *
                    <input
                      type="text"
                      required
                      value={projectForm.title}
                      onChange={(e) =>
                        setProjectForm({ ...projectForm, title: e.target.value })
                      }
                    />
                  </label>
                  <label>
                    Display Order
                    <input
                      type="number"
                      min={1}
                      value={projectForm.order}
                      onChange={(e) =>
                        setProjectForm({ ...projectForm, order: e.target.value })
                      }
                    />
                  </label>
                  <label className="span-2">
                    Step-by-Step Description * (put each step on a new line)
                    <textarea
                      rows={5}
                      required
                      placeholder={"Built the frontend interface with React and glassmorphism styling\nConnected Firebase Firestore for real-time data updates\nDeployed the production build with responsive mobile support"}
                      value={projectForm.description}
                      onChange={(e) =>
                        setProjectForm({
                          ...projectForm,
                          description: e.target.value,
                        })
                      }
                    />
                  </label>
                  {projectForm.description.trim() && (
                    <div className="span-2 admin-steps-preview">
                      <span className="admin-steps-preview-label">Step Preview:</span>
                      <ol>
                        {projectForm.description
                          .split(/\r?\n/)
                          .map((line) =>
                            line
                              .replace(/^\s*(?:[-*•]|\d+[.)]|step\s*\d+\s*[:.-]?)\s*/i, "")
                              .trim()
                          )
                          .filter(Boolean)
                          .map((step, i) => (
                            <li key={i}>
                              <span>{String(i + 1).padStart(2, "0")}</span>
                              {step}
                            </li>
                          ))}
                      </ol>
                    </div>
                  )}

                  <div className="span-2 admin-asset-field">
                    <label>
                      Project Screenshot URL
                      <input
                        type="text"
                        placeholder="https://res.cloudinary.com/..."
                        value={projectForm.image}
                        onChange={(e) =>
                          setProjectForm({ ...projectForm, image: e.target.value })
                        }
                      />
                    </label>
                    <AssetUploadControls
                      accept="image/*"
                      folder="projects"
                      resourceType="image"
                      cloudinaryConfig={cloudinaryConfig}
                      onUploaded={(url, provider) => {
                        setProjectForm((prev) => ({ ...prev, image: url }));
                        showToast("success", `Image uploaded via ${provider}.`);
                      }}
                      onError={(msg) => showToast("error", msg)}
                    />
                    {projectForm.image && (
                      <div
                        className={`admin-image-preview ${
                          projectForm.imageFit === "cover" ? "is-cover" : ""
                        }`}
                      >
                        <img src={projectForm.image} alt="Project preview" />
                      </div>
                    )}
                  </div>

                  <label>
                    Image Fit Mode
                    <select
                      value={projectForm.imageFit}
                      onChange={(e) =>
                        setProjectForm({ ...projectForm, imageFit: e.target.value })
                      }
                    >
                      <option value="contain">Fit Full Image (Recommended)</option>
                      <option value="cover">Fill / Crop to Frame</option>
                    </select>
                  </label>

                  <label>
                    Tags (comma separated)
                    <input
                      type="text"
                      placeholder="React, Firebase, AI"
                      value={projectForm.tagsText}
                      onChange={(e) =>
                        setProjectForm({ ...projectForm, tagsText: e.target.value })
                      }
                    />
                  </label>

                  <label>
                    GitHub Link
                    <input
                      type="url"
                      value={projectForm.githubLink}
                      onChange={(e) =>
                        setProjectForm({ ...projectForm, githubLink: e.target.value })
                      }
                    />
                  </label>
                  <label>
                    Live Demo Link
                    <input
                      type="url"
                      value={projectForm.liveLink}
                      onChange={(e) =>
                        setProjectForm({ ...projectForm, liveLink: e.target.value })
                      }
                    />
                  </label>

                  <label className="admin-checkbox span-2">
                    <input
                      type="checkbox"
                      checked={projectForm.featured}
                      onChange={(e) =>
                        setProjectForm({
                          ...projectForm,
                          featured: e.target.checked,
                        })
                      }
                    />
                    <span>Featured Project</span>
                  </label>

                  <div className="span-2 admin-form-actions">
                    <button
                      type="submit"
                      className="admin-btn admin-btn-primary"
                      disabled={savingProject}
                    >
                      <Plus size={15} />
                      {savingProject
                        ? "Saving..."
                        : editingProjectId
                          ? "Update Project"
                          : "Add Project"}
                    </button>
                  </div>
                </form>
              </section>

              <section className="admin-card glass">
                <h3>Existing Projects ({projects.length})</h3>
                <div className="admin-list">
                  {projects.map((p) => (
                    <div className="admin-list-row" key={p.id}>
                      <div className="admin-list-meta">
                        <strong>{p.title}</strong>
                        <span>{(p.tags || []).join(" · ")}</span>
                      </div>
                      <div className="admin-row-actions">
                        <button
                          type="button"
                          className="admin-btn admin-btn-ghost admin-btn-sm"
                          onClick={() => {
                            setEditingProjectId(p.id);
                            setProjectForm({
                              title: p.title || "",
                              description: p.description || "",
                              image: p.image || "",
                              imageFit: p.imageFit || "contain",
                              tagsText: (p.tags || []).join(", "),
                              githubLink: p.githubLink || "",
                              liveLink: p.liveLink || "",
                              featured: Boolean(p.featured),
                              order: p.order || 1,
                            });
                          }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="admin-btn admin-btn-danger admin-btn-sm"
                          onClick={() => handleDeleteProject(p.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* EXPERIENCE TAB */}
          {activeTab === "experience" && (
            <div className="admin-stack">
              <section className="admin-card glass">
                <div className="admin-card-head">
                  <div>
                    <h2>{editingExpId ? "Edit Experience" : "Add Experience"}</h2>
                    <p>Manage roles, internships, and team contributions.</p>
                  </div>
                  {editingExpId && (
                    <button
                      type="button"
                      className="admin-btn admin-btn-ghost admin-btn-sm"
                      onClick={resetExpForm}
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>

                <form onSubmit={handleSaveExp} className="admin-form-grid">
                  <label>
                    Role / Title *
                    <input
                      type="text"
                      required
                      value={expForm.role}
                      onChange={(e) =>
                        setExpForm({ ...expForm, role: e.target.value })
                      }
                    />
                  </label>
                  <label>
                    Organization *
                    <input
                      type="text"
                      required
                      value={expForm.organization}
                      onChange={(e) =>
                        setExpForm({ ...expForm, organization: e.target.value })
                      }
                    />
                  </label>
                  <label>
                    Start Date *
                    <input
                      type="text"
                      required
                      placeholder="2025"
                      value={expForm.startDate}
                      onChange={(e) =>
                        setExpForm({ ...expForm, startDate: e.target.value })
                      }
                    />
                  </label>
                  <label>
                    End Date
                    <input
                      type="text"
                      placeholder="Present"
                      disabled={expForm.current}
                      value={expForm.current ? "Present" : expForm.endDate}
                      onChange={(e) =>
                        setExpForm({ ...expForm, endDate: e.target.value })
                      }
                    />
                  </label>
                  <label>
                    Order
                    <input
                      type="number"
                      min={1}
                      value={expForm.order}
                      onChange={(e) =>
                        setExpForm({ ...expForm, order: e.target.value })
                      }
                    />
                  </label>
                  <label className="admin-checkbox">
                    <input
                      type="checkbox"
                      checked={expForm.current}
                      onChange={(e) =>
                        setExpForm({ ...expForm, current: e.target.checked })
                      }
                    />
                    <span>Currently working here</span>
                  </label>
                  <label className="span-2">
                    Description *
                    <textarea
                      rows={3}
                      required
                      value={expForm.description}
                      onChange={(e) =>
                        setExpForm({ ...expForm, description: e.target.value })
                      }
                    />
                  </label>
                  <div className="span-2 admin-form-actions">
                    <button
                      type="submit"
                      className="admin-btn admin-btn-primary"
                      disabled={savingExp}
                    >
                      {savingExp
                        ? "Saving..."
                        : editingExpId
                          ? "Update Experience"
                          : "Add Experience"}
                    </button>
                  </div>
                </form>
              </section>

              <section className="admin-card glass">
                <h3>Existing Experience ({experience.length})</h3>
                <div className="admin-list">
                  {experience.map((exp) => (
                    <div className="admin-list-row" key={exp.id}>
                      <div className="admin-list-meta">
                        <strong>{exp.role}</strong>
                        <span>
                          {exp.organization} · {exp.startDate} —{" "}
                          {exp.current ? "Present" : exp.endDate}
                        </span>
                      </div>
                      <div className="admin-row-actions">
                        <button
                          type="button"
                          className="admin-btn admin-btn-ghost admin-btn-sm"
                          onClick={() => {
                            setEditingExpId(exp.id);
                            setExpForm({
                              role: exp.role || "",
                              organization: exp.organization || "",
                              description: exp.description || "",
                              startDate: exp.startDate || "",
                              endDate: exp.endDate || "",
                              current: Boolean(exp.current),
                              order: exp.order || 1,
                            });
                          }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="admin-btn admin-btn-danger admin-btn-sm"
                          onClick={() => handleDeleteExp(exp.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* SKILLS & EDUCATION TAB */}
          {activeTab === "skills" && (
            <div className="admin-stack">
              <section className="admin-card glass">
                <div className="admin-card-head">
                  <div>
                    <h2>Skills</h2>
                    <p>Add or remove skills and categories — changes save immediately to Firebase.</p>
                  </div>
                  <button
                    type="button"
                    className="admin-btn admin-btn-primary admin-btn-sm"
                    onClick={handleSaveSkills}
                    disabled={savingSkills}
                  >
                    {savingSkills ? "Saving..." : "Save All Skills"}
                  </button>
                </div>

                <form onSubmit={handleAddSkillCategory} className="admin-category-add">
                  <input
                    type="text"
                    placeholder="New skill category (e.g. AIML, Cloud & DevOps)..."
                    value={newCategoryName}
                    onChange={(e) => {
                      const val = e.target.value;
                      setNewCategoryName(val);
                      setNewCategoryIcon(inferSkillIconId(val));
                    }}
                  />
                  <select
                    className="admin-icon-select"
                    value={newCategoryIcon}
                    onChange={(e) => setNewCategoryIcon(e.target.value)}
                    aria-label="Choose category icon"
                  >
                    {SKILL_ICON_OPTIONS.map((opt) => (
                      <option value={opt.id} key={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="admin-btn admin-btn-ghost admin-btn-sm"
                    disabled={savingSkills || !newCategoryName.trim()}
                  >
                    <Plus size={14} /> Add Category
                  </button>
                </form>

                <div className="admin-skills-grid">
                  {Object.entries(skillsForm).map(([key, items]) => {
                    const title =
                      key === "tools"
                        ? "Tool Kit"
                        : key.replace(/[_-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
                    const currentIconVal = skillIconsForm[key] || inferSkillIconId(key);
                    const isCustomUrl =
                      typeof currentIconVal === "string" &&
                      (currentIconVal.startsWith("http") || currentIconVal.startsWith("/"));
                    const IconComp = getSkillIconComponent(currentIconVal, key);

                    return (
                      <div className="admin-skill-box" key={key}>
                        <div className="admin-skill-box-head">
                          <div className="admin-skill-title-row">
                            <span className="admin-skill-icon-preview">
                              {isCustomUrl ? (
                                <img src={currentIconVal} alt={title} />
                              ) : (
                                <IconComp size={16} />
                              )}
                            </span>
                            <h4>{title}</h4>
                          </div>
                          <button
                            type="button"
                            className="admin-btn admin-btn-danger admin-btn-sm"
                            onClick={() => handleRemoveSkillCategory(key)}
                            title={`Remove ${title} category`}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>

                        <div className="admin-skill-icon-row">
                          <select
                            className="admin-icon-select"
                            value={isCustomUrl ? "__custom__" : currentIconVal}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val === "__custom__") {
                                const url = window.prompt(
                                  "Paste custom icon image/SVG URL (https://... or /icon.svg):",
                                  isCustomUrl ? currentIconVal : ""
                                );
                                if (url && url.trim()) {
                                  void handleChangeCategoryIcon(key, url.trim());
                                }
                              } else {
                                void handleChangeCategoryIcon(key, val);
                              }
                            }}
                            aria-label={`Icon for ${title}`}
                          >
                            {SKILL_ICON_OPTIONS.map((opt) => (
                              <option value={opt.id} key={opt.id}>
                                Icon: {opt.label}
                              </option>
                            ))}
                            <option value="__custom__">Custom Image URL...</option>
                          </select>
                        </div>

                        <div className="admin-chip-wrap">
                          {(items || []).map((item) => (
                            <span className="admin-chip" key={item}>
                              {item}
                              <button
                                type="button"
                                onClick={() => handleRemoveSkill(key, item)}
                                aria-label={`Remove ${item}`}
                              >
                                ×
                              </button>
                            </span>
                          ))}
                        </div>
                        <div className="admin-chip-add">
                          <input
                            type="text"
                            placeholder={`Add ${title} skill...`}
                            value={newSkillInputs[key] || ""}
                            onChange={(e) =>
                              setNewSkillInputs((prev) => ({
                                ...prev,
                                [key]: e.target.value,
                              }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                void handleAddSkill(key);
                              }
                            }}
                          />
                          <button
                            type="button"
                            className="admin-btn admin-btn-ghost admin-btn-sm"
                            onClick={() => handleAddSkill(key)}
                          >
                            Add
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className="admin-card glass">
                <div className="admin-card-head">
                  <div>
                    <h2>
                      <GraduationCap size={18} style={{ display: "inline", marginRight: 8 }} />
                      {editingEduId ? "Edit Education" : "Education Timeline"}
                    </h2>
                    <p>Manage degrees and academic entries.</p>
                  </div>
                  {editingEduId && (
                    <button
                      type="button"
                      className="admin-btn admin-btn-ghost admin-btn-sm"
                      onClick={resetEduForm}
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>

                <form onSubmit={handleSaveEdu} className="admin-form-grid">
                  <label>
                    Degree *
                    <input
                      type="text"
                      required
                      value={eduForm.degree}
                      onChange={(e) =>
                        setEduForm({ ...eduForm, degree: e.target.value })
                      }
                    />
                  </label>
                  <label>
                    Field / Stream *
                    <input
                      type="text"
                      required
                      value={eduForm.field}
                      onChange={(e) =>
                        setEduForm({ ...eduForm, field: e.target.value })
                      }
                    />
                  </label>
                  <label>
                    Institution *
                    <input
                      type="text"
                      required
                      value={eduForm.institution}
                      onChange={(e) =>
                        setEduForm({ ...eduForm, institution: e.target.value })
                      }
                    />
                  </label>
                  <label>
                    Location *
                    <input
                      type="text"
                      required
                      value={eduForm.location}
                      onChange={(e) =>
                        setEduForm({ ...eduForm, location: e.target.value })
                      }
                    />
                  </label>
                  <label>
                    Duration *
                    <input
                      type="text"
                      required
                      placeholder="2024 - 2028"
                      value={eduForm.duration}
                      onChange={(e) =>
                        setEduForm({ ...eduForm, duration: e.target.value })
                      }
                    />
                  </label>
                  <label>
                    Order
                    <input
                      type="number"
                      min={1}
                      value={eduForm.order}
                      onChange={(e) =>
                        setEduForm({ ...eduForm, order: e.target.value })
                      }
                    />
                  </label>
                  <div className="span-2 admin-form-actions">
                    <button
                      type="submit"
                      className="admin-btn admin-btn-primary"
                      disabled={savingEdu}
                    >
                      {savingEdu
                        ? "Saving..."
                        : editingEduId
                          ? "Update Education"
                          : "Add Education"}
                    </button>
                  </div>
                </form>

                <div className="admin-list" style={{ marginTop: 20 }}>
                  {education.map((edu) => (
                    <div className="admin-list-row" key={edu.id}>
                      <div className="admin-list-meta">
                        <strong>
                          {edu.degree} — {edu.field}
                        </strong>
                        <span>
                          {edu.institution} · {edu.location} ({edu.duration})
                        </span>
                      </div>
                      <div className="admin-row-actions">
                        <button
                          type="button"
                          className="admin-btn admin-btn-ghost admin-btn-sm"
                          onClick={() => {
                            setEditingEduId(edu.id);
                            setEduForm({
                              degree: edu.degree || "",
                              field: edu.field || "",
                              institution: edu.institution || "",
                              location: edu.location || "",
                              duration: edu.duration || "",
                              order: edu.order || 1,
                            });
                          }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="admin-btn admin-btn-danger admin-btn-sm"
                          onClick={() => handleDeleteEdu(edu.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* EMAIL INBOX TAB */}
          {activeTab === "emails" && (
            <section className="admin-card glass">
              <div className="admin-card-head">
                <div>
                  <h2>Email Messages Inbox</h2>
                  <p>View contact form submissions and reply directly via Nodemailer.</p>
                </div>
              </div>

              {replyingTo && (
                <form onSubmit={handleSendEmailReply} className="admin-reply-box">
                  <div className="admin-reply-head">
                    <strong>
                      Reply to {replyingTo.name} ({replyingTo.email})
                    </strong>
                    <button
                      type="button"
                      className="admin-btn admin-btn-ghost admin-btn-sm"
                      onClick={() => setReplyingTo(null)}
                    >
                      Cancel
                    </button>
                  </div>
                  <input
                    type="text"
                    value={replySubject}
                    onChange={(e) => setReplySubject(e.target.value)}
                    placeholder="Subject"
                    required
                  />
                  <textarea
                    rows={4}
                    value={replyBody}
                    onChange={(e) => setReplyBody(e.target.value)}
                    placeholder="Write your reply email..."
                    required
                  />
                  <button
                    type="submit"
                    className="admin-btn admin-btn-primary admin-btn-sm"
                    disabled={sendingReply}
                  >
                    <Send size={14} />
                    {sendingReply ? "Sending Email..." : "Send Email Reply"}
                  </button>
                </form>
              )}

              {messages.length === 0 ? (
                <p className="admin-muted">No contact messages yet.</p>
              ) : (
                <div className="admin-inbox-list">
                  {messages.map((msg) => (
                    <div className="admin-inbox-item" key={msg.id}>
                      <div className="admin-inbox-top">
                        <div>
                          <strong>{msg.name}</strong>{" "}
                          <span className="admin-muted">&lt;{msg.email}&gt;</span>
                        </div>
                        <div className="admin-row-actions">
                          {msg.replied ? (
                            <span className="admin-status-replied">
                              <CheckCircle2 size={13} /> Replied
                            </span>
                          ) : (
                            <span className="admin-status-pending">Pending</span>
                          )}
                          <span className="admin-time">
                            {formatTimestamp(msg.createdAt)}
                          </span>
                        </div>
                      </div>
                      <p className="admin-inbox-body">{msg.message}</p>
                      {msg.replyText && (
                        <div className="admin-sent-reply">
                          <span>Your reply:</span> {msg.replyText}
                        </div>
                      )}
                      <div className="admin-row-actions">
                        <button
                          type="button"
                          className="admin-btn admin-btn-primary admin-btn-sm"
                          onClick={() => openEmailReply(msg)}
                        >
                          <Mail size={14} /> Reply via Email
                        </button>
                        <button
                          type="button"
                          className="admin-btn admin-btn-danger admin-btn-sm"
                          onClick={() => deleteContactMessage(msg.id)}
                        >
                          <Trash2 size={14} /> Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* LIVE CHATS TAB */}
          {activeTab === "chats" && (
            <section className="admin-card glass admin-chats-shell">
              <div className="admin-chats-list">
                <h3>Visitor Chats ({chats.length})</h3>
                {chats.length === 0 ? (
                  <p className="admin-muted">No live chat sessions yet.</p>
                ) : (
                  chats.map((chat) => (
                    <button
                      type="button"
                      key={chat.id}
                      className={`admin-chat-item ${
                        selectedChatId === chat.id ? "active" : ""
                      }`}
                      onClick={() => setSelectedChatId(chat.id)}
                    >
                      <div className="admin-chat-item-top">
                        <strong>{chat.visitorName || "Visitor"}</strong>
                        {chat.unreadByAdmin && <span className="admin-dot-unread" />}
                      </div>
                      <p>{chat.lastMessage || "Started a chat"}</p>
                    </button>
                  ))
                )}
              </div>

              <div className="admin-chat-thread">
                {!selectedChat ? (
                  <div className="admin-chat-empty">
                    <MessageCircle size={28} />
                    <p>Select a conversation on the left to view &amp; reply in real time.</p>
                  </div>
                ) : (
                  <>
                    <div className="admin-chat-thread-head">
                      <div>
                        <strong>{selectedChat.visitorName}</strong>
                        {selectedChat.visitorEmail && (
                          <span> · {selectedChat.visitorEmail}</span>
                        )}
                      </div>
                      <button
                        type="button"
                        className="admin-btn admin-btn-danger admin-btn-sm"
                        onClick={async () => {
                          if (!window.confirm("Delete this chat conversation?")) return;
                          await deleteChatThread(selectedChat.id);
                          setSelectedChatId(null);
                        }}
                      >
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>

                    <div className="admin-chat-bubbles">
                      {chatMessages.map((m) => (
                        <div
                          key={m.id}
                          className={`admin-chat-bubble ${
                            m.sender === "admin" ? "is-admin" : "is-visitor"
                          }`}
                        >
                          <p>{m.text}</p>
                          <span>{formatTimestamp(m.createdAt)}</span>
                        </div>
                      ))}
                      <div ref={chatEndRef} />
                    </div>

                    <form onSubmit={handleSendChatReply} className="admin-chat-reply">
                      <input
                        type="text"
                        placeholder="Reply to visitor..."
                        value={chatReplyText}
                        onChange={(e) => setChatReplyText(e.target.value)}
                      />
                      <button
                        type="submit"
                        className="admin-btn admin-btn-primary admin-btn-sm"
                        disabled={sendingChatReply || !chatReplyText.trim()}
                      >
                        <Send size={14} /> Send
                      </button>
                    </form>
                  </>
                )}
              </div>
            </section>
          )}

          {/* UPLOAD SETTINGS TAB */}
          {activeTab === "settings" && (
            <section className="admin-card glass">
              <div className="admin-card-head">
                <div>
                  <h2>Cloudinary Upload Settings</h2>
                  <p>
                    Configure your Cloudinary unsigned upload preset to upload project screenshots, portrait PNGs, and Resume PDFs directly from this dashboard.
                  </p>
                </div>
              </div>

              <form onSubmit={handleSaveCloudinarySettings} className="admin-form-grid">
                <label>
                  Cloudinary Cloud Name
                  <input
                    type="text"
                    placeholder="e.g. dxyz123abc"
                    value={cloudinaryConfig.cloudName}
                    onChange={(e) =>
                      setCloudinaryConfig({
                        ...cloudinaryConfig,
                        cloudName: e.target.value,
                      })
                    }
                  />
                </label>
                <label>
                  Unsigned Upload Preset
                  <input
                    type="text"
                    placeholder="e.g. portfolio_unsigned"
                    value={cloudinaryConfig.uploadPreset}
                    onChange={(e) =>
                      setCloudinaryConfig({
                        ...cloudinaryConfig,
                        uploadPreset: e.target.value,
                      })
                    }
                  />
                </label>
                <div className="span-2 admin-form-actions">
                  <button type="submit" className="admin-btn admin-btn-primary">
                    Save Upload Settings
                  </button>
                </div>
              </form>

              <div className="admin-help-note">
                <strong>Quick Cloudinary Setup (Free):</strong>
                <ol>
                  <li>Sign in to Cloudinary → <strong>Settings → Upload → Upload presets</strong>.</li>
                  <li>Click <strong>Add upload preset</strong>, set <strong>Signing Mode</strong> to <strong>Unsigned</strong>, and save.</li>
                  <li>Copy your <strong>Cloud name</strong> (from Dashboard) and <strong>Upload preset name</strong> above (or add them to <code>frontend/.env</code> as <code>VITE_CLOUDINARY_CLOUD_NAME</code> &amp; <code>VITE_CLOUDINARY_UPLOAD_PRESET</code>).</li>
                </ol>
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
