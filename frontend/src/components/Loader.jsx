import { useEffect, useState } from "react";
import "./Loader.css";

export default function Loader() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const start = Date.now();
    const duration = 2800;
    const tick = () => {
      const elapsed = Date.now() - start;
      const pct = Math.min(100, Math.round((elapsed / duration) * 100));
      setProgress(pct);
      if (elapsed < duration) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, []);

  return (
    <div className="loader-screen">
      <div className="loader-grid" />
      <div className="loader-core">
        <svg viewBox="0 0 120 120" className="loader-ring">
          <circle cx="60" cy="60" r="52" className="ring-track" />
          <circle cx="60" cy="60" r="52" className="ring-progress" />
          <circle cx="60" cy="60" r="38" className="ring-track ring-track-2" />
          <circle cx="60" cy="60" r="38" className="ring-progress ring-progress-2" />
        </svg>
        <span className="loader-percent">{progress}%</span>
      </div>
      <div className="loader-text">
        <span className="loader-name">BARATHRAM</span>
        <span className="loader-caption">initializing portfolio<span className="loader-dots">...</span></span>
      </div>
    </div>
  );
}
