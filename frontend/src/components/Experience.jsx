import { Briefcase } from "lucide-react";
import { usePortfolio } from "../context/PortfolioContext.jsx";
import "./Experience.css";

export default function Experience() {
  const { experience: items, experienceStatus: status } = usePortfolio();

  return (
    <section id="experience" className="section experience">
      <div className="container">
        <div className="section-head">
          <div className="eyebrow">
            <Briefcase size={13} /> Experience
          </div>
          <h2 className="section-title">
            Where I've <span className="grad">Contributed</span>
          </h2>
        </div>

        {status === "loading" && <div className="exp-list">{[1, 2].map((n) => <div key={n} className="exp-card glass skeleton-sm" />)}</div>}

        {status === "error" && (
          <div className="projects-empty glass">
            Unable to load experience right now.
          </div>
        )}

        {status === "ready" && items.length === 0 && (
          <div className="projects-empty glass">
            Experience entries are coming soon.
          </div>
        )}

        {status === "ready" && items.length > 0 && (
          <div className="exp-list">
            {items.map((exp) => (
              <div className="exp-card glass glass-hover" key={exp._id}>
                <div className="exp-card-left">
                  <span className="exp-duration">
                    {exp.startDate} — {exp.current ? "Present" : exp.endDate}
                  </span>
                </div>
                <div className="exp-card-right">
                  <h3 className="exp-role">{exp.role}</h3>
                  <span className="exp-org">{exp.organization}</span>
                  <p className="exp-desc">{exp.description}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
