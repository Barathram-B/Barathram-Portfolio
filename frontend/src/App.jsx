import { useEffect, useState } from "react";
import Loader from "./components/Loader.jsx";
import Navbar from "./components/Navbar.jsx";
import Hero from "./components/Hero.jsx";
import About from "./components/About.jsx";
import Education from "./components/Education.jsx";
import Skills from "./components/Skills.jsx";
import Projects from "./components/Projects.jsx";
import Experience from "./components/Experience.jsx";
import Contact from "./components/Contact.jsx";
import Footer from "./components/Footer.jsx";
import ScrollTop from "./components/ScrollTop.jsx";
import ChatWidget from "./components/ChatWidget.jsx";
import AdminPage from "./pages/AdminPage.jsx";
import { PortfolioProvider } from "./context/PortfolioContext.jsx";
import { ThemeProvider } from "./context/ThemeContext.jsx";
import { recordPortfolioVisit } from "./firebase/portfolioService.js";

function getNormalizedPath() {
  return window.location.pathname.replace(/\/+$/, "") || "/";
}

export default function App() {
  const [pathname, setPathname] = useState(() => getNormalizedPath());
  const [loading, setLoading] = useState(() => getNormalizedPath() !== "/barath-admin");

  useEffect(() => {
    const onPopState = () => setPathname(getNormalizedPath());
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    if (pathname === "/barath-admin") {
      setLoading(false);
      return undefined;
    }
    void recordPortfolioVisit();
    const timer = setTimeout(() => setLoading(false), 3000);
    return () => clearTimeout(timer);
  }, [pathname]);

  const isAdminRoute = pathname === "/barath-admin";

  return (
    <ThemeProvider>
      <PortfolioProvider>
        {isAdminRoute ? (
          <AdminPage />
        ) : (
          <>
            {loading && <Loader />}
            <div style={{ opacity: loading ? 0 : 1, transition: "opacity 0.6s ease" }}>
              <Navbar />
              <main>
                <Hero />
                <About />
                <Education />
                <Skills />
                <Projects />
                <Experience />
                <Contact />
              </main>
              <Footer />
              <ChatWidget />
              <ScrollTop />
            </div>
          </>
        )}
      </PortfolioProvider>
    </ThemeProvider>
  );
}
