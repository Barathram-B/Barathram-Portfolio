import { useEffect, useRef, useState } from "react";
import { MessageCircle, Send, X } from "lucide-react";
import { usePortfolio } from "../context/PortfolioContext.jsx";
import { useScrollLock } from "../hooks/useScrollLock.js";
import { isFirebaseConfigured } from "../firebase/config.js";
import {
  sendVisitorChatMessage,
  subscribeChatMessages,
} from "../firebase/portfolioService.js";
import "./ChatWidget.css";

const SESSION_KEY = "portfolio_chat_session_id";
const VISITOR_NAME_KEY = "portfolio_chat_visitor_name";
const VISITOR_EMAIL_KEY = "portfolio_chat_visitor_email";

function getOrCreateSessionId() {
  try {
    const existing = localStorage.getItem(SESSION_KEY);
    if (existing) return existing;
    const created =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? `chat_${crypto.randomUUID()}`
        : `chat_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(SESSION_KEY, created);
    return created;
  } catch {
    return `chat_${Date.now()}`;
  }
}

export default function ChatWidget() {
  const { profile } = usePortfolio();
  const [open, setOpen] = useState(false);
  const [sessionId] = useState(() => getOrCreateSessionId());
  const [visitorName, setVisitorName] = useState(() => {
    try {
      return localStorage.getItem(VISITOR_NAME_KEY) || "";
    } catch {
      return "";
    }
  });
  const [visitorEmail, setVisitorEmail] = useState(() => {
    try {
      return localStorage.getItem(VISITOR_EMAIL_KEY) || "";
    } catch {
      return "";
    }
  });
  const [hasProfile, setHasProfile] = useState(() => Boolean(visitorName.trim()));
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef(null);

  useScrollLock(open);

  useEffect(() => {
    if (!open || !isFirebaseConfigured) return undefined;
    const unsubscribe = subscribeChatMessages(
      sessionId,
      (list) => setMessages(list),
      () => {}
    );
    return () => unsubscribe();
  }, [open, sessionId]);

  useEffect(() => {
    if (open) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, open]);

  const handleStartOrSend = async (e) => {
    e.preventDefault();
    const cleanName = visitorName.trim();
    const cleanEmail = visitorEmail.trim();
    const cleanText = input.trim();

    if (!cleanName) {
      setError("Please enter your name.");
      return;
    }
    if (!cleanText) return;
    if (!isFirebaseConfigured) {
      setError("Live chat is unavailable right now.");
      return;
    }

    setSending(true);
    setError("");
    try {
      try {
        localStorage.setItem(VISITOR_NAME_KEY, cleanName);
        localStorage.setItem(VISITOR_EMAIL_KEY, cleanEmail);
      } catch {
        // Ignore storage errors
      }
      setHasProfile(true);
      setInput("");
      await sendVisitorChatMessage({
        sessionId,
        visitorName: cleanName,
        visitorEmail: cleanEmail,
        text: cleanText,
      });
    } catch {
      setError("Failed to send message. Please try again.");
      setInput(cleanText);
    } finally {
      setSending(false);
    }
  };

  const avatarSrc = profile.aboutPhoto || "/about-portrait.png";

  return (
    <div className="chat-widget">
      {open && (
        <div className="chat-panel glass" role="dialog" aria-label="Chat with Barathram">
          <div className="chat-panel-head">
            <div className="chat-head-user">
              <div className="chat-avatar">
                <img
                  src={avatarSrc}
                  alt={profile.fullName}
                  onError={(e) => (e.currentTarget.style.display = "none")}
                />
                <span className="chat-online-dot" />
              </div>
              <div>
                <h4>Chat with {profile.fullName}</h4>
                <p>Usually replies promptly</p>
              </div>
            </div>
            <button
              type="button"
              className="chat-close-btn"
              onClick={() => setOpen(false)}
              aria-label="Close chat"
            >
              <X size={18} />
            </button>
          </div>

          <div className="chat-messages">
            <div className="chat-bubble chat-bubble-admin">
              <p>
                Hi! Have a quick question, project idea, or role in mind? Drop a message here and I&apos;ll reply directly.
              </p>
            </div>

            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`chat-bubble ${
                  msg.sender === "visitor" ? "chat-bubble-visitor" : "chat-bubble-admin"
                }`}
              >
                <p>{msg.text}</p>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>

          <form className="chat-form" onSubmit={handleStartOrSend}>
            {!hasProfile && (
              <div className="chat-visitor-fields">
                <input
                  type="text"
                  placeholder="Your name *"
                  value={visitorName}
                  onChange={(e) => setVisitorName(e.target.value)}
                  required
                />
                <input
                  type="email"
                  placeholder="Email (optional)"
                  value={visitorEmail}
                  onChange={(e) => setVisitorEmail(e.target.value)}
                />
              </div>
            )}

            {error && <p className="chat-error">{error}</p>}

            <div className="chat-input-row">
              <input
                type="text"
                placeholder="Type your message..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={sending}
              />
              <button
                type="submit"
                className="chat-send-btn"
                disabled={sending || !input.trim()}
                aria-label="Send chat message"
              >
                <Send size={16} />
              </button>
            </div>
          </form>
        </div>
      )}

      <button
        type="button"
        className="chat-launcher"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? "Close chat" : "Chat with me"}
      >
        {open ? <X size={20} /> : <MessageCircle size={20} />}
        <span>{open ? "Close" : "Chat with me"}</span>
      </button>
    </div>
  );
}
