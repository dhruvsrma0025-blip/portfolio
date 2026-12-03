/**
 * Brevo (Sendinblue) transactional email helper.
 *
 * The API key is read from the server environment only. It is never exposed to
 * the browser: the Vite/WASM builds inline only VITE_* values into the client.
 */
import {
  BREVO_API_KEY,
  BREVO_SENDER_EMAIL,
  BREVO_SENDER_NAME,
  CONTACT_NOTIFICATION_EMAIL,
} from "./config.js";

const BREVO_ENDPOINT = "https://api.brevo.com/v3/smtp/email";

export function isEmailConfigured() {
  return Boolean(BREVO_API_KEY);
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/**
 * Send a contact-form notification through Brevo. Throws on failure so the
 * caller can report it and log the reason.
 */
export async function sendContactEmail({ name, email, subject, message }) {
  if (!BREVO_API_KEY) {
    throw new Error("BREVO_API_KEY is not configured on the server.");
  }

  const recipients = [CONTACT_NOTIFICATION_EMAIL].filter(Boolean);
  if (!recipients.length) {
    throw new Error("CONTACT_NOTIFICATION_EMAIL is not configured.");
  }

  const safeName = escapeHtml(name);
  const safeEmail = escapeHtml(email);
  const safeSubject = escapeHtml(subject);
  const safeMessage = escapeHtml(message).replace(/\r?\n/g, "<br />");

  const payload = {
    sender: {
      name: BREVO_SENDER_NAME,
      email: BREVO_SENDER_EMAIL,
    },
    to: recipients.map((address) => ({ email: address })),
    replyTo: { email, name },
    subject: `Portfolio enquiry — ${subject}`,
    htmlContent: `
      <div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#170c0a">
        <h2 style="margin:0 0 12px;font-size:20px">New portfolio message</h2>
        <p style="margin:4px 0"><strong>Name:</strong> ${safeName}</p>
        <p style="margin:4px 0"><strong>Email:</strong> ${safeEmail}</p>
        <p style="margin:4px 0"><strong>Subject:</strong> ${safeSubject}</p>
        <hr style="border:0;border-top:1px solid #ddd;margin:16px 0" />
        <div>${safeMessage}</div>
        <p style="margin-top:20px;color:#777;font-size:12px">
          Sent from the contact form on your portfolio website.
        </p>
      </div>
    `,
    textContent: [
      "New portfolio message",
      "",
      `Name: ${name}`,
      `Email: ${email}`,
      `Subject: ${subject}`,
      "",
      message,
    ].join("\n"),
  };

  // Brief network hiccups happen; retry once before giving up.
  let response;
  let lastError;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      response = await fetch(BREVO_ENDPOINT, {
        method: "POST",
        headers: {
          "api-key": BREVO_API_KEY,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(15000),
      });
      break;
    } catch (error) {
      lastError = error;
      if (attempt === 0) {
        await new Promise((resolve) => setTimeout(resolve, 500));
      }
    }
  }

  if (!response) {
    const detail =
      lastError?.cause?.code ||
      lastError?.cause?.message ||
      lastError?.message ||
      "unknown error";
    throw new Error(`Could not reach Brevo: ${detail}`);
  }

  const raw = await response.text();
  let data = null;
  if (raw) {
    try {
      data = JSON.parse(raw);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const detail = data?.message || data?.error || raw || `HTTP ${response.status}`;
    throw new Error(`Brevo rejected the email: ${detail}`);
  }

  return data;
}
