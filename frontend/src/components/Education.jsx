import { GraduationCap } from "lucide-react";
import { usePortfolio } from "../context/PortfolioContext.jsx";
import "./Education.css";

export default function Education() {
  const { education } = usePortfolio();
  return (
    <section id="education" className="section education">
      <div className="container">
        <div className="section-head">
          <div className="eyebrow">
            <GraduationCap size={13} /> Education
          </div>
          <h2 className="section-title">
            Academic <span className="grad">Journey</span>
          </h2>
          <p className="section-sub">The foundation behind the code.</p>
        </div>

        <div className="timeline">
          <div className="timeline-line" />
          {education.map((edu, i) => (
            <div className={`timeline-item ${i % 2 === 0 ? "left" : "right"}`} key={edu.id}>
              <div className="timeline-dot" />
              <div className="timeline-card glass glass-hover">
                <span className="timeline-duration">{edu.duration}</span>
                <h3 className="timeline-degree">{edu.degree}</h3>
                <span className="timeline-field">{edu.field}</span>
                <p className="timeline-institution">
                  {edu.institution} &middot; {edu.location}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
