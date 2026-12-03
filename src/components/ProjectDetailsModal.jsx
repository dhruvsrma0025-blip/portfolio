import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CodeXml, ExternalLink, Play, X } from "lucide-react";
import { mediaUrl } from "../lib/api";

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])';

/** Full-screen image lightbox for the screenshots gallery. */
function Lightbox({ src, alt, onClose }) {
  return (
    <div
      className="pf-lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={alt || "Screenshot"}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <button
        type="button"
        className="pf-lightbox-close"
        aria-label="Close image"
        onClick={onClose}
      >
        <X aria-hidden="true" size={22} />
      </button>
      <img className="pf-lightbox-img" src={src} alt={alt || ""} />
    </div>
  );
}

/**
 * Project details modal (glassmorphism, theme-aware).
 * Closes on Esc, on outside click, and on the X button. Body scroll is locked
 * while open and focus is trapped + restored.
 */
export default function ProjectDetailsModal({ project, onClose }) {
  const dialogRef = useRef(null);
  const overlayRef = useRef(null);
  const closeButtonRef = useRef(null);
  const previouslyFocused = useRef(null);
  const [closing, setClosing] = useState(false);
  const [lightbox, setLightbox] = useState(null); // { src, alt }

  // ---- close handling (with exit animation) -------------------------------
  const requestClose = useCallback(() => {
    setClosing((wasClosing) => {
      if (wasClosing) return wasClosing;
      window.setTimeout(onClose, 200);
      return true;
    });
  }, [onClose]);

  // ---- Esc key: close lightbox first, then modal --------------------------
  useEffect(() => {
    function onKeyDown(event) {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      if (lightbox) {
        setLightbox(null);
      } else {
        requestClose();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [lightbox, requestClose]);

  // ---- focus trap + restore ----------------------------------------------
  useEffect(() => {
    previouslyFocused.current = document.activeElement;
    const raf = window.requestAnimationFrame(() => closeButtonRef.current?.focus());

    function onKeyDown(event) {
      if (event.key !== "Tab") return;
      // Trap focus within the whole overlay (modal + open lightbox).
      const root = overlayRef.current || dialogRef.current;
      if (!root) return;
      const focusable = Array.from(root.querySelectorAll(FOCUSABLE)).filter(
        (el) => el.offsetParent !== null || el === closeButtonRef.current,
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !root.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.cancelAnimationFrame(raf);
      document.removeEventListener("keydown", onKeyDown);
      previouslyFocused.current?.focus?.();
    };
  }, []);

  // ---- lock body scroll ---------------------------------------------------
  useEffect(() => {
    const { body, documentElement } = document;
    const prevBodyOverflow = body.style.overflow;
    const prevHtmlOverflow = documentElement.style.overflow;
    body.style.overflow = "hidden";
    documentElement.style.overflow = "hidden";
    documentElement.classList.add("lenis-stopped");
    return () => {
      body.style.overflow = prevBodyOverflow;
      documentElement.style.overflow = prevHtmlOverflow;
      documentElement.classList.remove("lenis-stopped");
    };
  }, []);

  const {
    title,
    subtitle,
    image,
    techStack = [],
    liveLink,
    liveLabel,
    githubLink,
    goal,
    whatIDid = [],
    difficulties = [],
    whatILearned = [],
    screenshots = [],
  } = project || {};

  const labelledBy = "pf-modal-title";

  return createPortal(
    <div
      ref={overlayRef}
      className={`pf-modal-overlay${closing ? " is-closing" : ""}`}
      onMouseDown={(event) => {
        // close on outside click (click on backdrop, not content)
        if (event.target === event.currentTarget) requestClose();
      }}
    >
      <div
        ref={dialogRef}
        className={`pf-modal${closing ? " is-closing" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        data-lenis-prevent
      >
        <button
          ref={closeButtonRef}
          type="button"
          className="pf-modal-close"
          aria-label="Close project details"
          onClick={requestClose}
        >
          <X aria-hidden="true" size={20} />
        </button>

        <div className="pf-modal-content">
          {/* Top image section */}
          {image ? (
            <div className="pf-modal-hero">
              <img src={mediaUrl(image)} alt={title || ""} />
            </div>
          ) : null}

          <header className="pf-modal-header">
            <h2 id={labelledBy} className="pf-modal-title">
              {title}
            </h2>
            {subtitle ? <p className="pf-modal-subtitle">{subtitle}</p> : null}

            {/* Tech used */}
            {techStack.length ? (
              <div className="pf-modal-tech">
                {techStack.map((tech) => (
                  <span key={tech}>{tech}</span>
                ))}
              </div>
            ) : null}

            {/* Two buttons: live / play + GitHub repo, new tab */}
            {liveLink || githubLink ? (
              <div className="pf-modal-actions">
                {liveLink ? (
                  <a
                    className="pf-modal-btn pf-modal-btn-primary"
                    href={liveLink}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {liveLabel || "Live Demo"}
                    {liveLabel === "Play the game" ? (
                      <Play aria-hidden="true" size={15} />
                    ) : (
                      <ExternalLink aria-hidden="true" size={15} />
                    )}
                  </a>
                ) : null}
                {githubLink ? (
                  <a
                    className="pf-modal-btn"
                    href={githubLink}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <CodeXml aria-hidden="true" size={15} />
                    GitHub Repo
                  </a>
                ) : null}
              </div>
            ) : null}
          </header>

          <div className="pf-modal-body">
            {/* 1. Goal */}
            {goal ? (
              <section className="pf-modal-section">
                <h3 className="pf-modal-section-title">Goal</h3>
                <p className="pf-modal-text">{goal}</p>
              </section>
            ) : null}

            {/* 2. What I Did */}
            {whatIDid.length ? (
              <section className="pf-modal-section">
                <h3 className="pf-modal-section-title">What I Did</h3>
                <ul className="pf-modal-list">
                  {whatIDid.map((item, index) => (
                    <li key={index}>{item}</li>
                  ))}
                </ul>
              </section>
            ) : null}

            {/* 3. Difficulties and How I Solved Them */}
            {difficulties.length ? (
              <section className="pf-modal-section">
                <h3 className="pf-modal-section-title">Difficulties and How I Solved Them</h3>
                <div className="pf-difficulty-table-wrap">
                  <table className="pf-difficulty-table">
                    <thead>
                      <tr>
                        <th scope="col">Problem</th>
                        <th scope="col">Solution</th>
                      </tr>
                    </thead>
                    <tbody>
                      {difficulties.map((row, index) => (
                        <tr key={index}>
                          <td data-label="Problem">{row.problem}</td>
                          <td data-label="Solution">{row.solution}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            ) : null}

            {/* 4. What I Learned */}
            {whatILearned.length ? (
              <section className="pf-modal-section">
                <h3 className="pf-modal-section-title">What I Learned</h3>
                <ul className="pf-modal-list">
                  {whatILearned.map((item, index) => (
                    <li key={index}>{item}</li>
                  ))}
                </ul>
              </section>
            ) : null}

            {/* 5. Screenshots */}
            {screenshots.length ? (
              <section className="pf-modal-section">
                <h3 className="pf-modal-section-title">Screenshots</h3>
                <div className="pf-shots">
                  {screenshots.map((shot, index) => {
                    const src = mediaUrl(shot.src);
                    return (
                      <figure key={`${shot.src}-${index}`} className="pf-shot">
                        <button
                          type="button"
                          className="pf-shot-open"
                          aria-label={`Enlarge screenshot ${index + 1}`}
                          onClick={() => setLightbox({ src, alt: shot.alt || shot.caption || title })}
                        >
                          <img src={src} alt={shot.alt || shot.caption || title || ""} loading="lazy" decoding="async" />
                        </button>
                        {shot.caption ? <figcaption>{shot.caption}</figcaption> : null}
                      </figure>
                    );
                  })}
                </div>
              </section>
            ) : null}
          </div>
        </div>
      </div>

      {lightbox ? (
        <Lightbox src={lightbox.src} alt={lightbox.alt} onClose={() => setLightbox(null)} />
      ) : null}
    </div>,
    document.body,
  );
}
