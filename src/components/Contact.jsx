import { useState } from "react";
import { AlertCircle, CheckCircle2, Mail, Send } from "lucide-react";
import { usePortfolio } from "../context/PortfolioContext";
import { api } from "../lib/api";
import Reveal from "./Reveal";
import StarSticker from "./StarSticker";
import Tape from "./Tape";

const starPositions = [
  { top: "10%", left: "12%", size: 26, rotate: -10, color: "paper" },
  { top: "70%", left: "88%", size: 30, rotate: 16, color: "gold" },
  { top: "80%", left: "14%", size: 20, rotate: 8, color: "paper" },
];

export default function Contact() {
  const { profile, settings } = usePortfolio();
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const [delivered, setDelivered] = useState(true);

  const contactText =
    settings.contactText ||
    `Open to jobs and internships in office work, digital marketing and web building. Call ${profile.phone} or send an email.`;
  const ribbonText = settings.contactRibbonText || "the end";
  const deliveredText =
    settings.contactSuccessDelivered ||
    "Thanks for reaching out. Your message has been sent — I'll get back to you soon.";
  const savedText =
    settings.contactSuccessSaved ||
    "Your message is saved in my inbox — I'll get back to you soon.";

  async function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const payload = Object.fromEntries(new FormData(form).entries());

    if (payload.website) {
      setStatus("success");
      return;
    }

    setStatus("sending");
    setError("");

    try {
      const result = await api.post("/messages", payload);
      form.reset();
      setDelivered(result?.delivered !== false);
      setStatus("success");
    } catch (requestError) {
      setError(requestError.message);
      setStatus("error");
    }
  }

  return (
    <section
      id="contact"
      className="relative overflow-hidden px-6 py-20 sm:py-28"
    >
      {starPositions.map((star, index) => (
        <StarSticker key={index} {...star} />
      ))}

      <Reveal className="ribbon mx-auto mb-14 flex h-20 w-52 items-center justify-center pb-3 sm:h-24 sm:w-64">
        <span className="font-marker text-2xl text-(--color-canvas) sm:text-3xl">
          {ribbonText}
        </span>
      </Reveal>

      <Reveal
        className="paper-note relative mx-auto max-w-xl rounded-sm p-8 text-center sm:p-12"
        rotate={-1.5}
        delay={120}
      >
        <Tape top="-14px" left="calc(50% - 45px)" rotate={-6} />
        <p className="font-marker text-2xl text-(--color-accent)">
          {settings.contactKicker || "say hello"}
        </p>
        <h2 className="mt-2 font-display text-4xl tracking-tight sm:text-5xl">
          {settings.contactHeading || "LET'S WORK TOGETHER"}
        </h2>
        <p className="mx-auto mt-4 max-w-sm text-sm leading-relaxed text-(--color-ink)/80">
          {contactText}
        </p>
        <a
          href={`mailto:${profile.email}`}
          className="mt-8 inline-flex items-center gap-2 rounded-sm bg-(--color-accent) px-8 py-4 font-display text-sm tracking-wide text-(--color-canvas) transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--color-accent) focus-visible:ring-offset-2"
        >
          <Mail aria-hidden="true" size={16} />
          {profile.email.toUpperCase()}
        </a>

        {status === "success" ? (
          <div className="pf-contact-success" role="status" aria-live="polite">
            <CheckCircle2 aria-hidden="true" size={30} />
            <h3 className="font-marker text-2xl">message sent</h3>
            {delivered ? (
              <p>{deliveredText}</p>
            ) : (
              <p>{savedText}</p>
            )}
            <button
              type="button"
              className="pf-contact-again"
              onClick={() => setStatus("idle")}
            >
              Send another message
            </button>
          </div>
        ) : (
          <form className="mt-8 space-y-4 text-left" onSubmit={handleSubmit}>
            <label className="block font-body text-sm text-(--color-ink)">
              Your name
              <input
                required
                minLength={2}
                maxLength={100}
                className="mt-1 w-full rounded-sm border border-(--color-ink)/25 bg-white px-3 py-2 focus:outline-none focus:ring-2 focus:ring-(--color-accent)"
                type="text"
                name="name"
                autoComplete="name"
              />
            </label>
            <label className="block font-body text-sm text-(--color-ink)">
              Your email
              <input
                required
                className="mt-1 w-full rounded-sm border border-(--color-ink)/25 bg-white px-3 py-2 focus:outline-none focus:ring-2 focus:ring-(--color-accent)"
                type="email"
                name="email"
                autoComplete="email"
              />
            </label>
            <label className="block font-body text-sm text-(--color-ink)">
              Subject
              <input
                required
                maxLength={150}
                className="mt-1 w-full rounded-sm border border-(--color-ink)/25 bg-white px-3 py-2 focus:outline-none focus:ring-2 focus:ring-(--color-accent)"
                type="text"
                name="subject"
                placeholder="What would you like to talk about?"
              />
            </label>
            <label className="block font-body text-sm text-(--color-ink)">
              Message
              <textarea
                required
                minLength={5}
                maxLength={5000}
                name="message"
                rows="4"
                className="mt-1 w-full rounded-sm border border-(--color-ink)/25 bg-white px-3 py-2 focus:outline-none focus:ring-2 focus:ring-(--color-accent)"
              />
            </label>

            <label className="pf-honeypot" aria-hidden="true">
              Website
              <input
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
              />
            </label>

            {status === "error" ? (
              <div className="pf-contact-error" role="alert">
                <AlertCircle aria-hidden="true" size={17} />
                <span>
                  {error || "Your message could not be sent. Please try again."}{" "}
                  You can also email{" "}
                  <a href={`mailto:${profile.email}`}>{profile.email}</a>.
                </span>
              </div>
            ) : null}

            <button
              type="submit"
              disabled={status === "sending"}
              className="flex w-full items-center justify-center gap-2 rounded-sm bg-(--color-accent) px-8 py-4 font-display text-sm tracking-wide text-(--color-canvas) transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--color-accent) focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-70"
            >
              <Send aria-hidden="true" size={16} />
              {status === "sending" ? "SENDING…" : "SEND MESSAGE"}
            </button>
          </form>
        )}
      </Reveal>

      <footer className="mt-14 text-center font-body text-xs text-(--color-ink)/60">
        {settings.footerText}
        <span className="pf-footer-sep" aria-hidden="true">
          ·
        </span>
        <a className="pf-admin-link" href="/admin">
          Admin
        </a>
      </footer>
    </section>
  );
}
