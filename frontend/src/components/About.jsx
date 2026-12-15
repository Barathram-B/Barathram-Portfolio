import { Sparkles } from "lucide-react";
import { usePortfolio } from "../context/PortfolioContext.jsx";
import "./About.css";

export default function About() {
  const { profile } = usePortfolio();
  const portraitSrc =
    profile.aboutPhoto ||
    (profile.photo && profile.photo !== "/profile.jpg"
      ? profile.photo
      : "/about-portrait.png");

  return (
    <section id="about" className="section about">
      <div className="container about-inner">
        <div className="about-portrait-wrap">
          <div className="about-portrait-frame">
            <div className="about-portrait-circle" aria-hidden="true" />
            <img
              src={portraitSrc}
              alt={profile.fullName}
              className="about-portrait-img"
              onError={(e) => (e.currentTarget.style.display = "none")}
            />
          </div>
        </div>

        <div className="about-text">
          <div className="eyebrow">
            <Sparkles size={13} /> About Me
          </div>
          {profile.about.map((para, i) => (
            <p className="about-para" key={i}>
              {para}
            </p>
          ))}
        </div>
      </div>
    </section>
  );
}
