import React, { useEffect, useState } from "react";
import {
  User,
  Cpu,
  GraduationCap,
  Briefcase,
  Mail,
  Menu,
  X,
  Home,
  Sun,
  Moon,
} from "lucide-react";
import { usePortfolio } from "../context/PortfolioContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { useScrollLock } from "../hooks/useScrollLock.js";
import "./Navbar.css";

const Navbar = () => {
  const { profile } = usePortfolio();
  const { theme, toggleTheme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState("home");
  const [imgError, setImgError] = useState(false);

  useScrollLock(isOpen);

  const profileImg = profile.aboutPhoto || "/about-portrait.png";
  const firstName = profile.firstName || "BARATH";
  const lastName = profile.lastName || "RAM";
  const fullNameText = profile.name || "BARATHRAM";

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);

      const sections = [
        "home",
        "about",
        "education",
        "skills",
        "projects",
        "experience",
        "contact",
      ];

      for (const section of sections) {
        const element = document.getElementById(section);

        if (element) {
          const rect = element.getBoundingClientRect();

          if (rect.top <= 120 && rect.bottom >= 120) {
            setActiveSection(section);
            break;
          }
        }
      }
    };

    handleScroll();

    window.addEventListener("scroll", handleScroll);

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  const navItems = [
    { id: "about", label: "About", icon: User },
    { id: "skills", label: "Skills", icon: Cpu },
    { id: "education", label: "Education", icon: GraduationCap },
    { id: "projects", label: "Projects", icon: Briefcase },
    { id: "contact", label: "Contact", icon: Mail },
  ];

  const handleNavClick = (id) => {
    const wasOpen = isOpen;
    setIsOpen(false);

    const scrollTarget = () => {
      const element = document.getElementById(id);
      if (element) {
        element.scrollIntoView({
          behavior: "smooth",
        });
      }
    };

    if (wasOpen) {
      setTimeout(scrollTarget, 40);
    } else {
      scrollTarget();
    }
  };

  const handleHomeClick = () => {
    const wasOpen = isOpen;
    setIsOpen(false);

    const scrollTop = () => {
      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    };

    if (wasOpen) {
      setTimeout(scrollTop, 40);
    } else {
      scrollTop();
    }
  };

  return (
    <>
      {/* Desktop / Main Navbar */}
      <header className={`navbar ${scrolled ? "navbar-scrolled" : ""}`}>
        <div className="navbar-inner container">
          {/* Logo (wordmark only) */}
          <button
            type="button"
            className="navbar-logo"
            onClick={handleHomeClick}
            aria-label="Go to home"
          >
            <span className="logo-text">
              <span className="logo-purple">{firstName}</span>
              <span>{lastName}</span>
            </span>
          </button>

          {/* Desktop Navigation */}
          <nav className="navbar-links">
            <button
              type="button"
              onClick={handleHomeClick}
              className={activeSection === "home" ? "active" : ""}
            >
              <Home size={14} />
              <span>Home</span>
            </button>

            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;

              return (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => handleNavClick(item.id)}
                  className={isActive ? "active" : ""}
                >
                  <Icon size={14} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Controls: Theme Toggle + Mobile Menu */}
          <div className="navbar-actions">
            <button
              type="button"
              className="theme-toggle"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
              title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
            >
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            <button
              type="button"
              className="navbar-toggle"
              onClick={() => setIsOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={22} />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Sidebar */}
      <div className={`mobile-menu ${isOpen ? "open" : ""}`}>
        <div
          className="mobile-overlay"
          onClick={() => setIsOpen(false)}
        />

        <aside className="mobile-sidebar">
          <div className="mobile-header">
            <span>Navigation</span>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close navigation menu"
            >
              <X size={20} />
            </button>
          </div>

          <div className="mobile-profile">
            <div className="profile-image-wrapper">
              {!imgError ? (
                <img
                  src={profileImg}
                  onError={() => setImgError(true)}
                  alt={fullNameText}
                />
              ) : (
                <span>{firstName.charAt(0)}</span>
              )}
            </div>

            <h3>
              <span className="logo-purple">{firstName}</span>
              <span>{lastName}</span>
            </h3>

            <p>{profile.navbarRole || "Full Stack & AI Developer"}</p>
          </div>

          <nav className="mobile-links">
            <button
              type="button"
              className={activeSection === "home" ? "active" : ""}
              onClick={handleHomeClick}
            >
              <Home size={17} />
              <span>Home</span>
            </button>

            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;

              return (
                <button
                  type="button"
                  key={item.id}
                  className={isActive ? "active" : ""}
                  onClick={() => handleNavClick(item.id)}
                >
                  <Icon size={17} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="mobile-footer">
            © {new Date().getFullYear()} {fullNameText}
          </div>
        </aside>
      </div>
    </>
  );
};

export default Navbar;
