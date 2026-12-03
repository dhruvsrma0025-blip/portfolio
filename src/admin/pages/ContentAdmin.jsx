import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ExternalLink,
  Image as ImageIcon,
  LayoutTemplate,
  MessageSquareQuote,
  MousePointerClick,
  Navigation,
  Save,
  Sparkles,
  Type,
} from "lucide-react";
import { api } from "../../lib/api";
import { notifyPortfolioUpdated } from "../../lib/sync";
import { Field } from "../components/Field";
import ImageGalleryEditor from "../components/ImageGalleryEditor";
import ImageUpload from "../components/ImageUpload";
import { PageLoader } from "../components/Loader";
import { useToast } from "../components/Toast";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

export default function ContentAdmin() {
  const toast = useToast();
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useDocumentTitle("Site content");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api.get("/admin/bootstrap");
      setSettings(data.settings);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function update(field, value) {
    setSettings((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!settings) return;

    setSaving(true);
    try {
      const data = await api.put("/admin/settings", { settings });
      setSettings(data.settings);
      notifyPortfolioUpdated();
      toast.success("Site content saved and published.");
    } catch (saveError) {
      toast.error(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <PageLoader label="Loading site content…" />;

  if (error || !settings) {
    return (
      <div className="adm-error-card">
        <h2>We couldn't load your site content</h2>
        <p>{error || "Please try again."}</p>
        <button type="button" className="adm-btn adm-btn-primary" onClick={load}>
          Try again
        </button>
      </div>
    );
  }

  return (
    <form className="adm-page" onSubmit={handleSubmit}>
      <div className="adm-page-head">
        <div>
          <p className="adm-eyebrow">Portfolio content</p>
          <h1 className="adm-page-title">Site content</h1>
          <p className="adm-page-sub">
            Control every headline, label, button and decorative image across
            your public portfolio.
          </p>
        </div>
        <div className="adm-page-actions">
          <Link
            className="adm-btn adm-btn-ghost"
            to="/"
            target="_blank"
            rel="noreferrer"
          >
            <ExternalLink size={15} />
            Preview site
          </Link>
          <button
            type="submit"
            className="adm-btn adm-btn-primary"
            disabled={saving}
          >
            <Save size={16} />
            {saving ? "Saving…" : "Save changes"}
          </button>
        </div>
      </div>

      <section className="adm-content-banner">
        <div className="adm-content-banner-copy">
          <span className="adm-content-banner-kicker">
            <Sparkles size={14} />
            Live editor
          </span>
          <h2>Every visible word, in one place.</h2>
          <p>
            Change the navigation, section titles, calls to action and artwork.
            Save once and the public portfolio refreshes instantly.
          </p>
        </div>
        <div className="adm-content-banner-art" aria-hidden="true">
          <span>Aa</span>
          <span>01</span>
          <span>↗</span>
        </div>
      </section>

      <div className="adm-settings-grid">
        <section className="adm-card adm-card-wide">
          <div className="adm-card-head">
            <div className="adm-card-title-row">
              <span className="adm-card-icon">
                <Navigation size={18} />
              </span>
              <div>
                <h2 className="adm-card-title">Navigation & contents</h2>
                <p className="adm-card-sub">
                  Labels in the fixed header and the scrapbook table of
                  contents.
                </p>
              </div>
            </div>
          </div>
          <div className="adm-card-body">
            <p className="adm-content-section-label">Header navigation</p>
            <div className="adm-form-grid">
              <Field label="About label" htmlFor="nav-about" required>
                <input
                  id="nav-about"
                  className="adm-input"
                  value={settings.navAboutLabel || ""}
                  onChange={(event) =>
                    update("navAboutLabel", event.target.value)
                  }
                  maxLength={40}
                  required
                />
              </Field>
              <Field label="Skills label" htmlFor="nav-skills" required>
                <input
                  id="nav-skills"
                  className="adm-input"
                  value={settings.navSkillsLabel || ""}
                  onChange={(event) =>
                    update("navSkillsLabel", event.target.value)
                  }
                  maxLength={40}
                  required
                />
              </Field>
              <Field label="Education label" htmlFor="nav-education" required>
                <input
                  id="nav-education"
                  className="adm-input"
                  value={settings.navEducationLabel || ""}
                  onChange={(event) =>
                    update("navEducationLabel", event.target.value)
                  }
                  maxLength={40}
                  required
                />
              </Field>
              <Field label="Projects label" htmlFor="nav-projects" required>
                <input
                  id="nav-projects"
                  className="adm-input"
                  value={settings.navProjectsLabel || ""}
                  onChange={(event) =>
                    update("navProjectsLabel", event.target.value)
                  }
                  maxLength={40}
                  required
                />
              </Field>
              <Field label="Blog label" htmlFor="nav-blog" required>
                <input
                  id="nav-blog"
                  className="adm-input"
                  value={settings.navBlogLabel || ""}
                  onChange={(event) => update("navBlogLabel", event.target.value)}
                  maxLength={40}
                  required
                />
              </Field>
              <Field label="Contact label" htmlFor="nav-contact" required>
                <input
                  id="nav-contact"
                  className="adm-input"
                  value={settings.navContactLabel || ""}
                  onChange={(event) =>
                    update("navContactLabel", event.target.value)
                  }
                  maxLength={40}
                  required
                />
              </Field>
            </div>

            <p className="adm-content-section-label">Contents title</p>
            <div className="adm-form-grid">
              <Field label="First line" htmlFor="toc-title-top" required>
                <input
                  id="toc-title-top"
                  className="adm-input"
                  value={settings.tocTitleTop || ""}
                  onChange={(event) =>
                    update("tocTitleTop", event.target.value)
                  }
                  maxLength={40}
                  required
                />
              </Field>
              <Field label="Middle line" htmlFor="toc-title-middle" required>
                <input
                  id="toc-title-middle"
                  className="adm-input"
                  value={settings.tocTitleMiddle || ""}
                  onChange={(event) =>
                    update("tocTitleMiddle", event.target.value)
                  }
                  maxLength={40}
                  required
                />
              </Field>
              <Field label="Last line" htmlFor="toc-title-bottom" required>
                <input
                  id="toc-title-bottom"
                  className="adm-input"
                  value={settings.tocTitleBottom || ""}
                  onChange={(event) =>
                    update("tocTitleBottom", event.target.value)
                  }
                  maxLength={40}
                  required
                />
              </Field>
              <Field
                label="Contents intro"
                htmlFor="toc-intro"
                className="adm-field-full"
                hint={`${(settings.tocIntro || "").length} / 500 characters`}
              >
                <textarea
                  id="toc-intro"
                  className="adm-textarea"
                  rows={3}
                  value={settings.tocIntro || ""}
                  onChange={(event) => update("tocIntro", event.target.value)}
                  maxLength={500}
                />
              </Field>
            </div>

            <p className="adm-content-section-label">Contents links</p>
            <div className="adm-form-grid">
              <Field label="About entry" htmlFor="toc-about" required>
                <input
                  id="toc-about"
                  className="adm-input"
                  value={settings.tocAboutLabel || ""}
                  onChange={(event) =>
                    update("tocAboutLabel", event.target.value)
                  }
                  maxLength={60}
                  required
                />
              </Field>
              <Field label="Skills entry" htmlFor="toc-skills" required>
                <input
                  id="toc-skills"
                  className="adm-input"
                  value={settings.tocSkillsLabel || ""}
                  onChange={(event) =>
                    update("tocSkillsLabel", event.target.value)
                  }
                  maxLength={60}
                  required
                />
              </Field>
              <Field label="Education entry" htmlFor="toc-education" required>
                <input
                  id="toc-education"
                  className="adm-input"
                  value={settings.tocEducationLabel || ""}
                  onChange={(event) =>
                    update("tocEducationLabel", event.target.value)
                  }
                  maxLength={60}
                  required
                />
              </Field>
              <Field label="Projects entry" htmlFor="toc-projects" required>
                <input
                  id="toc-projects"
                  className="adm-input"
                  value={settings.tocProjectsLabel || ""}
                  onChange={(event) =>
                    update("tocProjectsLabel", event.target.value)
                  }
                  maxLength={60}
                  required
                />
              </Field>
              <Field label="Contact entry" htmlFor="toc-contact" required>
                <input
                  id="toc-contact"
                  className="adm-input"
                  value={settings.tocContactLabel || ""}
                  onChange={(event) =>
                    update("tocContactLabel", event.target.value)
                  }
                  maxLength={60}
                  required
                />
              </Field>
            </div>
          </div>
        </section>

        <section className="adm-card">
          <div className="adm-card-head">
            <div className="adm-card-title-row">
              <span className="adm-card-icon">
                <Type size={18} />
              </span>
              <div>
                <h2 className="adm-card-title">Section headings</h2>
                <p className="adm-card-sub">
                  The big words that introduce each part of your portfolio.
                </p>
              </div>
            </div>
          </div>
          <div className="adm-card-body">
            <div className="adm-form-grid">
              <Field label="Skills kicker" htmlFor="skills-kicker">
                <input
                  id="skills-kicker"
                  className="adm-input"
                  value={settings.skillsKicker || ""}
                  onChange={(event) =>
                    update("skillsKicker", event.target.value)
                  }
                  maxLength={60}
                />
              </Field>
              <Field label="Skills heading" htmlFor="skills-heading" required>
                <input
                  id="skills-heading"
                  className="adm-input"
                  value={settings.skillsHeading || ""}
                  onChange={(event) =>
                    update("skillsHeading", event.target.value)
                  }
                  maxLength={80}
                  required
                />
              </Field>
              <Field
                label="Education heading"
                htmlFor="education-heading"
                required
              >
                <input
                  id="education-heading"
                  className="adm-input"
                  value={settings.educationHeading || ""}
                  onChange={(event) =>
                    update("educationHeading", event.target.value)
                  }
                  maxLength={80}
                  required
                />
              </Field>
              <Field
                label="Projects heading"
                htmlFor="projects-heading"
                required
              >
                <input
                  id="projects-heading"
                  className="adm-input"
                  value={settings.projectsHeading || ""}
                  onChange={(event) =>
                    update("projectsHeading", event.target.value)
                  }
                  maxLength={80}
                  required
                />
              </Field>
              <Field
                label="Contact ribbon text"
                htmlFor="contact-ribbon"
                className="adm-field-full"
              >
                <input
                  id="contact-ribbon"
                  className="adm-input"
                  value={settings.contactRibbonText || ""}
                  onChange={(event) =>
                    update("contactRibbonText", event.target.value)
                  }
                  maxLength={60}
                />
              </Field>
            </div>
          </div>
        </section>

        <section className="adm-card">
          <div className="adm-card-head">
            <div className="adm-card-title-row">
              <span className="adm-card-icon">
                <MousePointerClick size={18} />
              </span>
              <div>
                <h2 className="adm-card-title">Buttons & captions</h2>
                <p className="adm-card-sub">
                  The small calls to action and handwritten details.
                </p>
              </div>
            </div>
          </div>
          <div className="adm-card-body">
            <div className="adm-form-grid">
              <Field label="Hero button" htmlFor="hero-cta">
                <input
                  id="hero-cta"
                  className="adm-input"
                  value={settings.heroCtaLabel || ""}
                  onChange={(event) =>
                    update("heroCtaLabel", event.target.value)
                  }
                  maxLength={60}
                  placeholder="VIEW THE WORK"
                />
              </Field>
              <Field label="About button" htmlFor="about-cta">
                <input
                  id="about-cta"
                  className="adm-input"
                  value={settings.aboutCtaLabel || ""}
                  onChange={(event) =>
                    update("aboutCtaLabel", event.target.value)
                  }
                  maxLength={60}
                  placeholder="VIEW WORK"
                />
              </Field>
              <Field
                label="About sticker"
                htmlFor="about-sticker"
                className="adm-field-full"
                hint="The rotated note beside your About photo."
              >
                <input
                  id="about-sticker"
                  className="adm-input"
                  value={settings.aboutStickerText || ""}
                  onChange={(event) =>
                    update("aboutStickerText", event.target.value)
                  }
                  maxLength={120}
                  placeholder="learning · building · growing"
                />
              </Field>
              <Field
                label="About photo caption"
                htmlFor="about-caption"
                className="adm-field-full"
                hint="Leave empty to use your first name and the current year."
              >
                <input
                  id="about-caption"
                  className="adm-input"
                  value={settings.aboutCaption || ""}
                  onChange={(event) =>
                    update("aboutCaption", event.target.value)
                  }
                  maxLength={80}
                  placeholder="dhruv, 2026"
                />
              </Field>
            </div>
          </div>
        </section>

        <section className="adm-card adm-card-wide">
          <div className="adm-card-head">
            <div className="adm-card-title-row">
              <span className="adm-card-icon">
                <ImageIcon size={18} />
              </span>
              <div>
                <h2 className="adm-card-title">Section images</h2>
                <p className="adm-card-sub">
                  Swap the artwork beside your skills and projects. Portrait
                  photos live on the About page.
                </p>
              </div>
            </div>
          </div>
          <div className="adm-card-body">
            <div className="adm-image-grid">
              <ImageUpload
                label="Skills workspace image"
                aspect="wide"
                value={settings.skillsImage || ""}
                onChange={(value) => update("skillsImage", value)}
                hint="Shown beside the skill cards."
              />
              <ImageUpload
                label="Projects quote image"
                aspect="wide"
                value={settings.projectsImage || ""}
                onChange={(value) => update("projectsImage", value)}
                hint="Shown next to the project quote."
              />
            </div>

            <div className="adm-content-divider" />

            <ImageGalleryEditor
              images={settings.projectGalleryImages || []}
              onChange={(value) => update("projectGalleryImages", value)}
              label="Project gallery strip"
              hint="Extra images shown in the small strip under your projects. Project thumbnails are added automatically."
            />
          </div>
        </section>

        <section className="adm-card adm-card-wide">
          <div className="adm-card-head">
            <div className="adm-card-title-row">
              <span className="adm-card-icon">
                <MessageSquareQuote size={18} />
              </span>
              <div>
                <h2 className="adm-card-title">Contact confirmations</h2>
                <p className="adm-card-sub">
                  The thank-you message visitors see after sending a note.
                </p>
              </div>
            </div>
          </div>
          <div className="adm-card-body">
            <div className="adm-form-grid">
              <Field
                label="Email delivered"
                htmlFor="contact-success-delivered"
                className="adm-field-full"
                hint="Shown when the notification email was sent successfully."
              >
                <textarea
                  id="contact-success-delivered"
                  className="adm-textarea"
                  rows={3}
                  value={settings.contactSuccessDelivered || ""}
                  onChange={(event) =>
                    update("contactSuccessDelivered", event.target.value)
                  }
                  maxLength={500}
                />
              </Field>
              <Field
                label="Saved to inbox only"
                htmlFor="contact-success-saved"
                className="adm-field-full"
                hint="Shown when the message was saved but email delivery was unavailable."
              >
                <textarea
                  id="contact-success-saved"
                  className="adm-textarea"
                  rows={3}
                  value={settings.contactSuccessSaved || ""}
                  onChange={(event) =>
                    update("contactSuccessSaved", event.target.value)
                  }
                  maxLength={500}
                />
              </Field>
            </div>

            <div className="adm-content-note">
              <LayoutTemplate size={17} />
              <span>
                Contact heading, description, footer and social links live in{" "}
                <Link to="/admin/settings?tab=website">
                  Website settings
                </Link>
                .
              </span>
            </div>
          </div>
        </section>
      </div>

      <div className="adm-save-bar">
        <span>Save once to publish every content change to the live site.</span>
        <button
          type="submit"
          className="adm-btn adm-btn-primary"
          disabled={saving}
        >
          <Save size={16} />
          {saving ? "Saving…" : "Save changes"}
        </button>
      </div>
    </form>
  );
}
