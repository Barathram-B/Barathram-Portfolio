import { FolderGit2, Github, ExternalLink } from "lucide-react";
import { usePortfolio } from "../context/PortfolioContext.jsx";
import "./Projects.css";

function parseProjectSteps(description, steps) {
  if (Array.isArray(steps) && steps.length > 0) {
    return steps.map((s) => String(s).trim()).filter(Boolean);
  }
  if (!description || typeof description !== "string") return [];
  return description
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)]|step\s*\d+\s*[:.-]?)\s*/i, "").trim())
    .filter(Boolean);
}

export default function Projects() {
  const { projects, projectsStatus: status } = usePortfolio();

  return (
    <section id="projects" className="section projects">
      <div className="container">
        <div className="section-head">
          <div className="eyebrow">
            <FolderGit2 size={13} /> Projects
          </div>
          <h2 className="section-title">
            Things I've <span className="grad">Built</span>
          </h2>
        </div>

        {status === "loading" && (
          <div className="projects-grid">
            {[1, 2, 3].map((n) => (
              <div className="project-card glass skeleton" key={n} />
            ))}
          </div>
        )}

        {status === "error" && (
          <div className="projects-empty glass">
            Unable to load projects right now.
          </div>
        )}

        {status === "ready" && projects.length === 0 && (
          <div className="projects-empty glass">
            Projects are coming soon.
          </div>
        )}

        {status === "ready" && projects.length > 0 && (
          <div className="projects-grid">
            {projects.map((p) => {
              const steps = parseProjectSteps(p.description, p.steps);
              return (
                <article className="project-card glass glass-hover" key={p._id}>
                  {p.image && (
                    <div className={`project-image ${p.imageFit === "cover" ? "is-cover" : ""}`}>
                      <img src={p.image} alt={p.title} loading="lazy" />
                    </div>
                  )}
                  <div className="project-body">
                    {p.featured && <span className="project-featured">Featured</span>}
                    <h3 className="project-title">{p.title}</h3>
                    {steps.length > 0 && (
                      <ol className="project-steps">
                        {steps.map((step, index) => (
                          <li className="project-step" key={index}>
                            <span className="project-step-num">
                              {String(index + 1).padStart(2, "0")}
                            </span>
                            <span className="project-step-text">{step}</span>
                          </li>
                        ))}
                      </ol>
                    )}
                    {p.tags?.length > 0 && (
                      <div className="project-tags">
                        {p.tags.map((tag) => (
                          <span className="project-tag" key={tag}>
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="project-links">
                      {p.liveLink && (
                        <a href={p.liveLink} target="_blank" rel="noreferrer" className="btn btn-primary btn-sm">
                          <ExternalLink size={15} /> Live Demo
                        </a>
                      )}
                      {p.githubLink && (
                        <a href={p.githubLink} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
                          <Github size={15} /> Source Code
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
