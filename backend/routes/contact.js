import express from "express";
import nodemailer from "nodemailer";

const router = express.Router();

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function createTransporter() {
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!user || !pass || pass.startsWith("your_")) {
    throw new Error("Missing SMTP_USER or SMTP_PASS in environment variables");
  }

  const common = {
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  };

  if (process.env.SMTP_HOST) {
    const port = Number(process.env.SMTP_PORT || 587);
    return nodemailer.createTransport({
      ...common,
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: { user, pass },
    });
  }

  return nodemailer.createTransport({
    ...common,
    service: "gmail",
    auth: { user, pass },
  });
}

async function sendEmail({
  senderName,
  toEmail,
  toName,
  replyToEmail,
  replyToName,
  subject,
  text,
  html,
}) {
  const brevoKey = process.env.BREVO_API_KEY?.trim();
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail = (
    process.env.MAIL_FROM ||
    process.env.SMTP_USER ||
    "barathram0206@gmail.com"
  ).trim();

  // 1. Brevo HTTP API (works on Render Free Tier over HTTPS port 443)
  if (brevoKey) {
    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/json",
        "api-key": brevoKey,
      },
      body: JSON.stringify({
        sender: { name: senderName, email: fromEmail },
        to: [{ email: toEmail, name: toName || toEmail }],
        replyTo: { email: replyToEmail, name: replyToName || replyToEmail },
        subject,
        textContent: text,
        htmlContent: html,
      }),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.message || `Brevo API error (${response.status})`);
    }
    return;
  }

  // 2. Resend HTTP API (alternative HTTPS provider)
  if (resendKey) {
    const resendFrom =
      process.env.RESEND_FROM?.trim() || `${senderName} <onboarding@resend.dev>`;
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: resendFrom,
        to: [toEmail],
        reply_to: replyToEmail,
        subject,
        text,
        html,
      }),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.message || `Resend API error (${response.status})`);
    }
    return;
  }

  // 3. Nodemailer SMTP (for localhost or paid servers allowing outbound SMTP)
  const transporter = createTransporter();
  await transporter.sendMail({
    from: `"${senderName.replaceAll('"', "")}" <${fromEmail}>`,
    to: toEmail,
    replyTo: `"${(replyToName || replyToEmail).replaceAll('"', "")}" <${replyToEmail}>`,
    subject,
    text,
    html,
  });
}

async function verifyAdminRequest(req) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token) {
    return { ok: false, status: 401, message: "Missing authorization token." };
  }

  const apiKey = process.env.FIREBASE_API_KEY;
  if (!apiKey) {
    return {
      ok: false,
      status: 500,
      message: "FIREBASE_API_KEY is not configured on the backend.",
    };
  }

  const adminEmail = (process.env.ADMIN_EMAIL || "barathram0206@gmail.com")
    .trim()
    .toLowerCase();

  try {
    const response = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken: token }),
      }
    );

    if (!response.ok) {
      return { ok: false, status: 401, message: "Invalid or expired session token." };
    }

    const data = await response.json();
    const userEmail = data.users?.[0]?.email?.trim().toLowerCase();

    if (!userEmail || userEmail !== adminEmail) {
      return { ok: false, status: 403, message: "Forbidden: admin access only." };
    }

    return { ok: true, email: userEmail };
  } catch {
    return { ok: false, status: 500, message: "Failed to verify admin token." };
  }
}

// POST /api/contact -> send visitor contact form email
router.post("/", async (req, res) => {
  try {
    const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    const email = typeof req.body?.email === "string" ? req.body.email.trim() : "";
    const message = typeof req.body?.message === "string" ? req.body.message.trim() : "";

    if (!name || !email || !message) {
      return res.status(400).json({ message: "Name, email, and message are all required." });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ message: "Please provide a valid email address." });
    }

    const receiver = (
      process.env.MAIL_TO ||
      process.env.SMTP_USER ||
      "barathram0206@gmail.com"
    ).trim();

    await sendEmail({
      senderName: "Portfolio Contact",
      toEmail: receiver,
      toName: "Barathram B",
      replyToEmail: email,
      replyToName: name,
      subject: `Portfolio Contact from ${name}`,
      text: `Name: ${name}\nEmail: ${email}\n\nMessage:\n${message}`,
      html: `
        <div style="font-family: Inter, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px;">
          <h2 style="margin: 0 0 16px; color: #6d28d9;">New Portfolio Contact Message</h2>
          <p style="margin: 6px 0;"><strong>Name:</strong> ${escapeHtml(name)}</p>
          <p style="margin: 6px 0;"><strong>Email:</strong> <a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a></p>
          <hr style="margin: 18px 0; border: 0; border-top: 1px solid #e5e7eb;" />
          <p style="margin: 0 0 8px;"><strong>Message:</strong></p>
          <p style="white-space: pre-wrap; margin: 0; line-height: 1.6; color: #1f2937;">${escapeHtml(message)}</p>
        </div>
      `,
    });

    res.status(200).json({ message: "Email sent successfully" });
  } catch (err) {
    console.error("Email send error:", err.message);
    res.status(500).json({ message: "Failed to send email", error: err.message });
  }
});

// POST /api/contact/reply -> admin replies to a visitor's message
router.post("/reply", async (req, res) => {
  const authCheck = await verifyAdminRequest(req);
  if (!authCheck.ok) {
    return res.status(authCheck.status).json({ message: authCheck.message });
  }

  try {
    const to = typeof req.body?.to === "string" ? req.body.to.trim() : "";
    const recipientName =
      typeof req.body?.recipientName === "string" ? req.body.recipientName.trim() : "";
    const subject =
      typeof req.body?.subject === "string" && req.body.subject.trim()
        ? req.body.subject.trim()
        : "Re: Your message on Barathram B's Portfolio";
    const replyMessage =
      typeof req.body?.replyMessage === "string" ? req.body.replyMessage.trim() : "";

    if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
      return res.status(400).json({ message: "Valid recipient email is required." });
    }

    if (!replyMessage) {
      return res.status(400).json({ message: "Reply message cannot be empty." });
    }

    const replyAddress = (
      process.env.MAIL_TO ||
      process.env.SMTP_USER ||
      "barathram0206@gmail.com"
    ).trim();
    const greeting = recipientName ? `Hi ${recipientName},\n\n` : "";

    await sendEmail({
      senderName: "Barathram B",
      toEmail: to,
      toName: recipientName || to,
      replyToEmail: replyAddress,
      replyToName: "Barathram B",
      subject,
      text: `${greeting}${replyMessage}\n\nBest regards,\nBarathram B`,
      html: `
        <div style="font-family: Inter, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px;">
          ${recipientName ? `<p style="margin: 0 0 12px; color: #111827;">Hi ${escapeHtml(recipientName)},</p>` : ""}
          <p style="white-space: pre-wrap; margin: 0 0 20px; line-height: 1.65; color: #1f2937;">${escapeHtml(replyMessage)}</p>
          <hr style="margin: 18px 0; border: 0; border-top: 1px solid #e5e7eb;" />
          <p style="margin: 0; font-size: 14px; color: #4b5563;">Best regards,<br /><strong style="color: #6d28d9;">Barathram B</strong></p>
        </div>
      `,
    });

    res.status(200).json({ message: "Reply email sent successfully" });
  } catch (err) {
    console.error("Reply email error:", err.message);
    res.status(500).json({ message: "Failed to send reply email", error: err.message });
  }
});

export default router;
