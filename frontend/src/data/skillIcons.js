import {
  Bot,
  Brain,
  Cloud,
  Code2,
  Cpu,
  Database,
  Globe,
  Layers,
  Palette,
  Server,
  Shield,
  Smartphone,
  Sparkles,
  Terminal,
  Wrench,
} from "lucide-react";

export const SKILL_ICON_OPTIONS = [
  { id: "brain", label: "AI / Brain", Icon: Brain },
  { id: "bot", label: "Bot / Agents", Icon: Bot },
  { id: "sparkles", label: "GenAI / Sparkles", Icon: Sparkles },
  { id: "code", label: "Code", Icon: Code2 },
  { id: "server", label: "Server / Backend", Icon: Server },
  { id: "database", label: "Database", Icon: Database },
  { id: "cloud", label: "Cloud / DevOps", Icon: Cloud },
  { id: "cpu", label: "CPU / Systems", Icon: Cpu },
  { id: "wrench", label: "Tools / Wrench", Icon: Wrench },
  { id: "terminal", label: "Terminal / CLI", Icon: Terminal },
  { id: "layers", label: "Architecture", Icon: Layers },
  { id: "globe", label: "Web / Network", Icon: Globe },
  { id: "smartphone", label: "Mobile", Icon: Smartphone },
  { id: "shield", label: "Security", Icon: Shield },
  { id: "palette", label: "UI / Design", Icon: Palette },
];

const ICON_MAP = Object.fromEntries(
  SKILL_ICON_OPTIONS.map((opt) => [opt.id, opt.Icon])
);

export function inferSkillIconId(categoryKey = "") {
  const k = String(categoryKey).toLowerCase();
  if (k === "frontend") return "code";
  if (k === "backend") return "server";
  if (k === "tools") return "wrench";
  if (k === "java") return "cpu";

  if (/ai|ml|deep|neural|nlp|vision|data_science/.test(k)) return "brain";
  if (/bot|agent|robot/.test(k)) return "bot";
  if (/gen|llm|prompt/.test(k)) return "sparkles";
  if (/cloud|aws|gcp|azure|devops|docker|k8s/.test(k)) return "cloud";
  if (/db|sql|mongo|postgres|data/.test(k)) return "database";
  if (/mobile|android|ios|flutter/.test(k)) return "smartphone";
  if (/sec|cyber|auth/.test(k)) return "shield";
  if (/ui|ux|design|figma/.test(k)) return "palette";
  if (/term|cli|shell|linux/.test(k)) return "terminal";
  if (/web|net/.test(k)) return "globe";
  if (/arch|system|full/.test(k)) return "layers";
  return "code";
}

export function getSkillIconComponent(iconId, categoryKey) {
  if (iconId && ICON_MAP[iconId]) return ICON_MAP[iconId];
  return ICON_MAP[inferSkillIconId(categoryKey)] || Code2;
}
