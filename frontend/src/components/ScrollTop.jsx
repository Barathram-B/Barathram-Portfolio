import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";
import "./ScrollTop.css";

export default function ScrollTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 600);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: "smooth" });

  return (
    <button
      className={`scroll-top ${visible ? "visible" : ""}`}
      onClick={scrollToTop}
      aria-label="Scroll back to top"
    >
      <ArrowUp size={20} />
    </button>
  );
}
