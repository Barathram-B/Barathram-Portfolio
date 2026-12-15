import { Github, Linkedin } from "lucide-react";
import { usePortfolio } from "../context/PortfolioContext.jsx";
import "./Footer.css";

export default function Footer() {
  const { profile } = usePortfolio();

  return (
    <footer className="footer">
      <div className="container footer-inner">
        <span className="footer-copy">
          Designed and Developed by {profile.fullName || "Barathram"}
        </span>

        <div className="footer-socials">
          <a href={profile.socials.github} target="_blank" rel="noreferrer" className="icon-chip" aria-label="GitHub">
            <Github size={17} />
          </a>
          <a href={profile.socials.linkedin} target="_blank" rel="noreferrer" className="icon-chip" aria-label="LinkedIn">
            <Linkedin size={17} />
          </a>
        </div>
      </div>
    </footer>
  );
}
