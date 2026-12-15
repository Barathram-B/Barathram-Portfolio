import { useState } from "react";
import { Mail, Phone, MapPin, Send, Github, Linkedin, CheckCircle2 } from "lucide-react";
import { usePortfolio } from "../context/PortfolioContext.jsx";
import { logContactMessage } from "../firebase/portfolioService.js";
import "./Contact.css";

export default function Contact() {
  const { profile } = usePortfolio();
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [status, setStatus] = useState("idle"); // idle | sending | sent | error

  const INFO = [
    { icon: Mail, label: "Email", value: profile.email, href: `mailto:${profile.email}` },
    { icon: Phone, label: "Phone", value: profile.phone, href: `tel:${profile.phone}` },
    { icon: MapPin, label: "Location", value: profile.location, href: null },
  ];

  const handleChange = (e) => {
    if (status === "error" || status === "sent") {
      setStatus("idle");
    }
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus("sending");

    const name = form.name.trim();
    const email = form.email.trim();
    const message = form.message.trim();
    const apiBase = (
      import.meta.env.VITE_API_URL || "http://localhost:5000/api"
    ).replace(/\/+$/, "");

    try {
      const response = await fetch(`${apiBase}/contact`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name, email, message }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || "Failed to send email");
      }

      void logContactMessage({ name, email, message });
      setStatus("sent");
      setForm({ name: "", email: "", message: "" });
    } catch {
      setStatus("error");
    }
  };

  return (
    <section id="contact" className="section contact">
      <div className="container">
        <div className="section-head" style={{ margin: "0 auto 60px", textAlign: "center" }}>
          <div className="eyebrow" style={{ margin: "0 auto 18px" }}>
            <Send size={13} /> Get In Touch
          </div>
          <h2 className="section-title">
            Let's <span className="grad">Connect</span>
          </h2>
          <p className="section-sub" style={{ margin: "16px auto 0" }}>
            Have a project in mind or just want to say hi? Feel free to reach out.
          </p>
        </div>

        <div className="contact-grid">
          <div className="contact-info glass">
            <h3>Contact {profile.fullName}</h3>
            <div className="contact-info-list">
              {INFO.map((item) => (
                <div className="contact-info-item" key={item.label}>
                  <span className="icon-chip">
                    <item.icon size={18} />
                  </span>
                  <div>
                    <span className="contact-info-label">{item.label}</span>
                    {item.href ? (
                      <a href={item.href} className="contact-info-value">
                        {item.value}
                      </a>
                    ) : (
                      <span className="contact-info-value">{item.value}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
            <div className="contact-info-socials">
              <a href={profile.socials.github} target="_blank" rel="noreferrer" className="icon-chip">
                <Github size={18} />
              </a>
              <a href={profile.socials.linkedin} target="_blank" rel="noreferrer" className="icon-chip">
                <Linkedin size={18} />
              </a>
            </div>
          </div>

          <form className="contact-form glass" onSubmit={handleSubmit}>
            <label>
              Name
              <input
                type="text"
                name="name"
                placeholder="Your Name"
                required
                value={form.name}
                onChange={handleChange}
              />
            </label>
            <label>
              Email Address
              <input
                type="email"
                name="email"
                placeholder="hello@example.com"
                required
                value={form.email}
                onChange={handleChange}
              />
            </label>
            <label>
              Message
              <textarea
                name="message"
                rows={5}
                placeholder="Your Message..."
                required
                value={form.message}
                onChange={handleChange}
              />
            </label>

            <button type="submit" className="btn btn-primary" disabled={status === "sending"}>
              {status === "sending" ? (
                "Sending..."
              ) : status === "sent" ? (
                <>
                  <CheckCircle2 size={18} /> Message Sent
                </>
              ) : (
                <>
                  <Send size={16} /> Send Message
                </>
              )}
            </button>

            {status === "error" && (
              <p className="contact-form-error">
                Something went wrong — please try again or email directly.
              </p>
            )}
          </form>
        </div>
      </div>
    </section>
  );
}
