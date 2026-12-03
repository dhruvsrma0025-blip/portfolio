import { useCallback, useEffect, useState } from "react";
import { Image as ImageIcon, Link2, Save, UserRound } from "lucide-react";
import { api } from "../../lib/api";
import { notifyPortfolioUpdated } from "../../lib/sync";
import { Field } from "../components/Field";
import ImageUpload from "../components/ImageUpload";
import { PageLoader } from "../components/Loader";
import SocialLinksEditor from "../components/SocialLinksEditor";
import { useToast } from "../components/Toast";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

export default function AboutAdmin() {
  const toast = useToast();
  const [profile, setProfile] = useState(null);
  const [socialLinks, setSocialLinks] = useState([]);
  const [tagsText, setTagsText] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useDocumentTitle("About");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api.get("/admin/bootstrap");
      setProfile(data.profile);
      setSocialLinks(data.socialLinks || []);
      setTagsText((data.profile.aboutTags || []).join(", "));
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
    setProfile((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!profile) return;

    setSaving(true);
    try {
      const payload = {
        profile: {
          ...profile,
          aboutTags: tagsText
            .split(",")
            .map((tag) => tag.trim())
            .filter(Boolean),
        },
        socialLinks: socialLinks.map(({ platform, label, url }) => ({
          platform,
          label,
          url,
        })),
      };
      const data = await api.put("/admin/profile", payload);
      setProfile(data.profile);
      setSocialLinks(data.socialLinks || []);
      setTagsText((data.profile.aboutTags || []).join(", "));
      notifyPortfolioUpdated();
      toast.success("About section saved and published.");
    } catch (saveError) {
      toast.error(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <PageLoader label="Loading your profile…" />;

  if (error || !profile) {
    return (
      <div className="adm-error-card">
        <h2>We couldn't load your profile</h2>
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
          <h1 className="adm-page-title">About you</h1>
          <p className="adm-page-sub">
            Update the story, portrait and links visitors see in the About
            section.
          </p>
        </div>
        <div className="adm-page-actions">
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

      <div className="adm-settings-grid">
        <section className="adm-card">
          <div className="adm-card-head">
            <div className="adm-card-title-row">
              <span className="adm-card-icon">
                <UserRound size={18} />
              </span>
              <div>
                <h2 className="adm-card-title">Profile details</h2>
                <p className="adm-card-sub">
                  Your name, title and contact information.
                </p>
              </div>
            </div>
          </div>
          <div className="adm-card-body">
            <div className="adm-form-grid">
              <Field label="Full name" htmlFor="about-name" required>
                <input
                  id="about-name"
                  className="adm-input"
                  value={profile.name}
                  onChange={(event) => update("name", event.target.value)}
                  maxLength={120}
                  required
                />
              </Field>
              <Field label="Professional title" htmlFor="about-role" required>
                <input
                  id="about-role"
                  className="adm-input"
                  value={profile.role}
                  onChange={(event) => update("role", event.target.value)}
                  maxLength={160}
                  required
                />
              </Field>
              <Field label="Contact email" htmlFor="about-email" required>
                <input
                  id="about-email"
                  className="adm-input"
                  type="email"
                  value={profile.email}
                  onChange={(event) => update("email", event.target.value)}
                  required
                />
              </Field>
              <Field label="Phone" htmlFor="about-phone">
                <input
                  id="about-phone"
                  className="adm-input"
                  value={profile.phone}
                  onChange={(event) => update("phone", event.target.value)}
                  maxLength={40}
                />
              </Field>
              <Field
                label="Portfolio website URL"
                htmlFor="about-site-url"
                className="adm-field-full"
                hint="Used for SEO metadata and the canonical link."
              >
                <input
                  id="about-site-url"
                  className="adm-input"
                  type="url"
                  value={profile.siteUrl}
                  onChange={(event) => update("siteUrl", event.target.value)}
                  placeholder="https://your-site.com"
                />
              </Field>
              <Field
                label="Personal introduction"
                htmlFor="about-intro"
                className="adm-field-full"
                hint="A short line shown above the main About text."
              >
                <textarea
                  id="about-intro"
                  className="adm-textarea"
                  rows={3}
                  value={profile.intro}
                  onChange={(event) => update("intro", event.target.value)}
                  maxLength={700}
                />
              </Field>
            </div>
          </div>
        </section>

        <section className="adm-card">
          <div className="adm-card-head">
            <div className="adm-card-title-row">
              <span className="adm-card-icon">
                <ImageIcon size={18} />
              </span>
              <div>
                <h2 className="adm-card-title">Portrait images</h2>
                <p className="adm-card-sub">
                  The hero portrait and the photo in the About section.
                </p>
              </div>
            </div>
          </div>
          <div className="adm-card-body">
            <div className="adm-image-grid">
              <ImageUpload
                label="About photo"
                aspect="portrait"
                value={profile.aboutImage}
                onChange={(value) => update("aboutImage", value)}
              />
              <ImageUpload
                label="Hero portrait"
                aspect="portrait"
                value={profile.heroImage}
                onChange={(value) => update("heroImage", value)}
              />
            </div>
          </div>
        </section>

        <section className="adm-card adm-card-wide">
          <div className="adm-card-head">
            <div className="adm-card-title-row">
              <span className="adm-card-icon">
                <UserRound size={18} />
              </span>
              <div>
                <h2 className="adm-card-title">About section</h2>
                <p className="adm-card-sub">
                  The heading, description and tags shown on the corkboard.
                </p>
              </div>
            </div>
          </div>
          <div className="adm-card-body">
            <div className="adm-form-grid">
              <Field
                label="Section heading"
                htmlFor="about-heading"
                hint="A short marker-style heading, e.g. “about me”."
              >
                <input
                  id="about-heading"
                  className="adm-input"
                  value={profile.aboutHeading}
                  onChange={(event) =>
                    update("aboutHeading", event.target.value)
                  }
                  maxLength={80}
                />
              </Field>
              <Field
                label="Tags"
                htmlFor="about-tags"
                hint="Separate tags with commas."
              >
                <input
                  id="about-tags"
                  className="adm-input"
                  value={tagsText}
                  onChange={(event) => setTagsText(event.target.value)}
                  placeholder="Stenography, Office Management, Digital Marketing"
                />
              </Field>
              <Field
                label="About me description"
                htmlFor="about-text"
                className="adm-field-full"
                hint={`${profile.aboutText.length} / 4000 characters`}
              >
                <textarea
                  id="about-text"
                  className="adm-textarea"
                  rows={7}
                  value={profile.aboutText}
                  onChange={(event) => update("aboutText", event.target.value)}
                  maxLength={4000}
                />
              </Field>
            </div>
          </div>
        </section>

        <section className="adm-card adm-card-wide">
          <div className="adm-card-head">
            <div className="adm-card-title-row">
              <span className="adm-card-icon">
                <Link2 size={18} />
              </span>
              <div>
                <h2 className="adm-card-title">Social media links</h2>
                <p className="adm-card-sub">
                  These appear as buttons under your About description.
                </p>
              </div>
            </div>
          </div>
          <div className="adm-card-body">
            <SocialLinksEditor links={socialLinks} onChange={setSocialLinks} />
          </div>
        </section>
      </div>

      <div className="adm-save-bar">
        <span>
          Changes are published to the live portfolio as soon as you save.
        </span>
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
