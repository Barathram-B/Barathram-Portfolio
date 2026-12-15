import { Code2 } from "lucide-react";
import { usePortfolio } from "../context/PortfolioContext.jsx";
import { getSkillIconComponent } from "../data/skillIcons.js";
import "./Skills.css";

const CATEGORY_TITLES = {
  frontend: "Frontend",
  backend: "Backend",
  tools: "Tool Kit",
  java: "Java",
};

function formatCategoryTitle(key) {
  if (CATEGORY_TITLES[key]) return CATEGORY_TITLES[key];
  return key
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function Skills() {
  const { skills, skillIcons } = usePortfolio();

  const groups = Object.entries(skills || {})
    .filter(([, list]) => Array.isArray(list))
    .map(([key, items]) => {
      const iconSetting = skillIcons?.[key] || "";
      const isImageIcon =
        typeof iconSetting === "string" &&
        (iconSetting.startsWith("http") || iconSetting.startsWith("/"));
      return {
        key,
        title: formatCategoryTitle(key),
        Icon: getSkillIconComponent(iconSetting, key),
        customIconUrl: isImageIcon ? iconSetting : "",
        items,
      };
    });

  return (
    <section id="skills" className="section skills">
      <div className="container">
        <div className="section-head">
          <div className="eyebrow">
            <Code2 size={13} /> Skills
          </div>
          <h2 className="section-title">
            What I <span className="grad">Work With</span>
          </h2>
          <p className="section-sub">Tools and technologies I use to build end-to-end products.</p>
        </div>

        <div className="skills-grid">
          {groups.map((group) => {
            const Icon = group.Icon;
            return (
              <div className="skill-card glass glass-hover" key={group.key}>
                <div className="skill-card-head">
                  <span className="icon-chip">
                    {group.customIconUrl ? (
                      <img
                        src={group.customIconUrl}
                        alt={group.title}
                        style={{ width: 20, height: 20, objectFit: "contain" }}
                      />
                    ) : (
                      <Icon size={20} />
                    )}
                  </span>
                  <h3>{group.title}</h3>
                </div>
                <div className="skill-chips">
                  {group.items.map((item) => (
                    <span className="skill-chip" key={item.name}>
                      {item.name}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
