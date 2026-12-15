import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  education as defaultEducation,
  profile as defaultProfile,
  skills as defaultSkills,
} from "../data/config.js";
import { fetchPortfolioContent } from "../firebase/portfolioService.js";

const defaultContextProfile = {
  ...defaultProfile,
  firstName: "BARATH",
  lastName: "RAM",
  heroRole: "FULL STACK AND AI DEVELOPER",
  heroDescription:
    "Crafting intelligent web systems and machine learning pipelines. Specialized in full-stack architecture, cognitive AI models, and immersive interactive interfaces.",
  aboutPhoto: "/about-portrait.png",
  cvUrl: defaultProfile.resume,
  idTag: "ID // DEV-2026",
};

const PortfolioContext = createContext({
  profile: defaultContextProfile,
  skills: defaultSkills,
  skillIcons: {},
  education: defaultEducation,
  projects: [],
  projectsStatus: "loading",
  experience: [],
  experienceStatus: "loading",
  configured: false,
  refreshPortfolio: async () => {},
});

export function PortfolioProvider({ children }) {
  const [state, setState] = useState({
    profile: defaultContextProfile,
    skills: defaultSkills,
    skillIcons: {},
    education: defaultEducation,
    projects: [],
    projectsStatus: "loading",
    experience: [],
    experienceStatus: "loading",
    configured: false,
  });

  const refreshPortfolio = useCallback(async () => {
    try {
      const data = await fetchPortfolioContent();
      setState(data);
    } catch {
      setState((prev) => ({
        ...prev,
        projectsStatus: "error",
        experienceStatus: "error",
      }));
    }
  }, []);

  useEffect(() => {
    void refreshPortfolio();
  }, [refreshPortfolio]);

  return (
    <PortfolioContext.Provider value={{ ...state, refreshPortfolio }}>
      {children}
    </PortfolioContext.Provider>
  );
}

export function usePortfolio() {
  return useContext(PortfolioContext);
}
