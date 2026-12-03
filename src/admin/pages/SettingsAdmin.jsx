import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Check,
  Globe,
  KeyRound,
  Link2,
  Palette,
  Save,
  Search,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { api } from "../../lib/api";
import { formatDate } from "../../lib/format";
import { notifyPortfolioUpdated } from "../../lib/sync";
import { Field } from "../components/Field";
import ImageUpload from "../components/ImageUpload";
import { PageLoader } from "../components/Loader";
import SocialLinksEditor from "../components/SocialLinksEditor";
import { useToast } from "../components/Toast";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

const tabs = [
  { id: "profile", label: "Admin profile", icon: UserRound },
  { id: "website", label: "Website", icon: Globe },
  { id: "seo", label: "SEO & theme", icon: Palette },
  { id: "security", label: "Security", icon: ShieldCheck },
];

const themes = [
  {
    id: "crimson",
    label: "Crimson Paper",
    description: "The original warm scrapbook look.",
    colors: ["#7a2e2a", "#f6efe4", "#221a16"],
  },
  {
    id: "gold",
    label: "Ink & Gold",
    description: "Bronze accents on warm parchment.",
    colors: ["#8a5a1f", "#f7f1e3", "#241d12"],
  },
  {
    id: "forest",
    label: "Forest Ink",
    description: "Deep green with a fresh paper tone.",
    colors: ["#2f5d46", "#f1f4ed", "#16211a"],
  },
  {
    id: "ocean",
    label: "Ocean Press",
    description: "Cool navy accents and soft blue paper.",
    colors: ["#2d4f6b", "#eef3f6", "#152028"],
  },
  {
    id: "plum",
    label: "Plum Studio",
    description: "A rich plum with a rosy canvas.",
    colors: ["#5c3158", "#f5eef4", "#211521"],
  },
  {
    id: "mono",
    label: "Mono Print",
    description: "A crisp black-and-white editorial theme.",
    colors: ["#2b2b2b", "#f2f0ec", "#171717"],
  },
];

const emptyPassword = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

export default function SettingsAdmin() {
  const toast = useToast();
  const { updateUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [admin, setAdmin] = useState(null);
  const [profile, setProfile] = useState(null);
  const [settings, setSettings] = useState(null);
  const [socialLinks, setSocialLinks] = useState([]);
  const [accountForm, setAccountForm] = useState({
    name: "",
    email: "",
    avatarUrl: "",
  });
  const [websiteForm, setWebsiteForm] = useState({
    siteUrl: "",
    email: "",
    phone: "",
    contactKicker: "",
    contactHeading: "",
    contactText: "",
    footerText: "",
    projectQuoteText: "",
    projectQuoteAuthor: "",
  });
  const [marqueeText, setMarqueeText] = useState("");
  const [seoForm, setSeoForm] = useState({
    seoTitle: "",
    seoDescription: "",
    theme: "crimson",
  });
  const [passwordForm, setPasswordForm] = useState(emptyPassword);
  const [savingTab, setSavingTab] = useState("");

  useDocumentTitle("Settings");

  const requestedTab = searchParams.get("tab");
  const activeTab = tabs.some((tab) => tab.id === requestedTab)
    ? requestedTab
    : "profile";

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api.get("/admin/bootstrap");
      setAdmin(data.user);
      setProfile(data.profile);
      setSettings(data.settings);
      setSocialLinks(data.socialLinks || []);
      setAccountForm({
        name: data.user.name,
        email: data.user.email,
        avatarUrl: data.user.avatarUrl || "",
      });
      setWebsiteForm({
        siteUrl: data.profile.siteUrl || "",
        email: data.profile.email || "",
        phone: data.profile.phone || "",
        contactKicker: data.settings.contactKicker || "",
        contactHeading: data.settings.contactHeading || "",
        contactText: data.settings.contactText || "",
        footerText: data.settings.footerText || "",
        projectQuoteText: data.settings.projectQuoteText || "",
        projectQuoteAuthor: data.settings.projectQuoteAuthor || "",
      });
      setMarqueeText((data.settings.marqueeItems || []).join(", "));
      setSeoForm({
        seoTitle: data.settings.seoTitle || "",
        seoDescription: data.settings.seoDescription || "",
        theme: data.settings.theme || "crimson",
      });
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function selectTab(tab) {
    setSearchParams({ tab }, { replace: true });
  }

  function updateAccount(field, value) {
    setAccountForm((current) => ({ ...current, [field]: value }));
  }

  function updateWebsite(field, value) {
    setWebsiteForm((current) => ({ ...current, [field]: value }));
  }

  function updateSeo(field, value) {
    setSeoForm((current) => ({ ...current, [field]: value }));
  }

  function updatePassword(field, value) {
    setPasswordForm((current) => ({ ...current, [field]: value }));
  }

  async function saveAccount(event) {
    event.preventDefault();
    setSavingTab("profile");
    try {
      const data = await api.put("/admin/account", accountForm);
      setAdmin(data.user);
      updateUser(data.user);
      toast.success("Admin profile updated.");
    } catch (saveError) {
      toast.error(saveError.message);
    } finally {
      setSavingTab("");
    }
  }

  async function saveWebsite(event) {
    event.preventDefault();
    setSavingTab("website");
    try {
      const data = await api.put("/admin/settings", {
        profile: {
          siteUrl: websiteForm.siteUrl,
          email: websiteForm.email,
          phone: websiteForm.phone,
        },
        settings: {
          contactKicker: websiteForm.contactKicker,
          contactHeading: websiteForm.contactHeading,
          contactText: websiteForm.contactText,
          footerText: websiteForm.footerText,
          projectQuoteText: websiteForm.projectQuoteText,
          projectQuoteAuthor: websiteForm.projectQuoteAuthor,
          marqueeItems: marqueeText
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean),
        },
        socialLinks: socialLinks.map(({ platform, label, url }) => ({
          platform,
          label,
          url,
        })),
      });
      setProfile(data.profile);
      setSettings(data.settings);
      setSocialLinks(data.socialLinks || []);
      setMarqueeText((data.settings.marqueeItems || []).join(", "));
      notifyPortfolioUpdated();
      toast.success("Website settings saved and published.");
    } catch (saveError) {
      toast.error(saveError.message);
    } finally {
      setSavingTab("");
    }
  }

  async function saveSeo(event) {
    event.preventDefault();
    setSavingTab("seo");
    try {
      const data = await api.put("/admin/settings", {
        settings: {
          seoTitle: seoForm.seoTitle,
          seoDescription: seoForm.seoDescription,
          theme: seoForm.theme,
        },
      });
      setSettings(data.settings);
      notifyPortfolioUpdated();
      toast.success("SEO and theme settings saved.");
    } catch (saveError) {
      toast.error(saveError.message);
    } finally {
      setSavingTab("");
    }
  }

  async function savePassword(event) {
    event.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error("The new passwords do not match.");
      return;
    }
    setSavingTab("security");
    try {
      const data = await api.put("/admin/password", {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      setAdmin(data.user);
      updateUser(data.user);
      setPasswordForm(emptyPassword);
      toast.success(data.message || "Password updated.");
    } catch (saveError) {
      toast.error(saveError.message);
    } finally {
      setSavingTab("");
    }
  }

  if (loading) return <PageLoader label="Loading your settings…" />;

  if (error || !admin || !profile || !settings) {
    return (
      <div className="adm-error-card">
        <h2>We couldn't load your settings</h2>
        <p>{error || "Please try again."}</p>
        <button type="button" className="adm-btn adm-btn-primary" onClick={load}>
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="adm-page">
      <div className="adm-page-head">
        <div>
          <p className="adm-eyebrow">Workspace</p>
          <h1 className="adm-page-title">Settings</h1>
          <p className="adm-page-sub">
            Manage your admin account, website copy, SEO and visual theme.
          </p>
        </div>
      </div>

      <div className="adm-tabs" role="tablist" aria-label="Settings sections">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              className={`adm-tab ${activeTab === tab.id ? "is-active" : ""}`.trim()}
              onClick={() => selectTab(tab.id)}
            >
              <Icon size={16} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === "profile" ? (
        <form className="adm-settings-panel" onSubmit={saveAccount}>
          <section className="adm-card">
            <div className="adm-card-head">
              <div className="adm-card-title-row">
                <span className="adm-card-icon">
                  <UserRound size={18} />
                </span>
                <div>
                  <h2 className="adm-card-title">Admin profile</h2>
                  <p className="adm-card-sub">
                    Your name, login email and dashboard avatar.
                  </p>
                </div>
              </div>
            </div>
            <div className="adm-card-body">
              <div className="adm-settings-profile">
                <ImageUpload
                  label="Profile picture"
                  aspect="avatar"
                  value={accountForm.avatarUrl}
                  onChange={(value) => updateAccount("avatarUrl", value)}
                  hint="Shown in the sidebar and top bar."
                />
                <div className="adm-form-grid">
                  <Field label="Admin name" htmlFor="admin-name" required>
                    <input
                      id="admin-name"
                      className="adm-input"
                      value={accountForm.name}
                      onChange={(event) =>
                        updateAccount("name", event.target.value)
                      }
                      maxLength={120}
                      required
                    />
                  </Field>
                  <Field
                    label="Login email"
                    htmlFor="admin-email"
                    required
                    hint="You'll use this email to sign in."
                  >
                    <input
                      id="admin-email"
                      className="adm-input"
                      type="email"
                      value={accountForm.email}
                      onChange={(event) =>
                        updateAccount("email", event.target.value)
                      }
                      required
                    />
                  </Field>
                </div>
              </div>
            </div>
            <div className="adm-card-foot">
              <span className="adm-card-foot-note">
                Your admin account is separate from the public contact email.
              </span>
              <button
                type="submit"
                className="adm-btn adm-btn-primary"
                disabled={savingTab === "profile"}
              >
                <Save size={16} />
                {savingTab === "profile" ? "Saving…" : "Save profile"}
              </button>
            </div>
          </section>
        </form>
      ) : null}

      {activeTab === "website" ? (
        <form className="adm-settings-panel" onSubmit={saveWebsite}>
          <section className="adm-card">
            <div className="adm-card-head">
              <div className="adm-card-title-row">
                <span className="adm-card-icon">
                  <Globe size={18} />
                </span>
                <div>
                  <h2 className="adm-card-title">Portfolio website</h2>
                  <p className="adm-card-sub">
                    Public contact details and the address of your live site.
                  </p>
                </div>
              </div>
            </div>
            <div className="adm-card-body">
              <div className="adm-form-grid">
                <Field
                  label="Website URL"
                  htmlFor="website-url"
                  hint="Used for the canonical link and social metadata."
                >
                  <input
                    id="website-url"
                    className="adm-input"
                    type="url"
                    value={websiteForm.siteUrl}
                    onChange={(event) =>
                      updateWebsite("siteUrl", event.target.value)
                    }
                    placeholder="https://your-site.com"
                  />
                </Field>
                <Field label="Public contact email" htmlFor="website-email">
                  <input
                    id="website-email"
                    className="adm-input"
                    type="email"
                    value={websiteForm.email}
                    onChange={(event) =>
                      updateWebsite("email", event.target.value)
                    }
                  />
                </Field>
                <Field label="Phone number" htmlFor="website-phone">
                  <input
                    id="website-phone"
                    className="adm-input"
                    value={websiteForm.phone}
                    onChange={(event) =>
                      updateWebsite("phone", event.target.value)
                    }
                    maxLength={40}
                  />
                </Field>
              </div>
            </div>
          </section>

          <section className="adm-card">
            <div className="adm-card-head">
              <div className="adm-card-title-row">
                <span className="adm-card-icon">
                  <Search size={18} />
                </span>
                <div>
                  <h2 className="adm-card-title">Contact section copy</h2>
                  <p className="adm-card-sub">
                    The words shown in the final “say hello” section.
                  </p>
                </div>
              </div>
            </div>
            <div className="adm-card-body">
              <div className="adm-form-grid">
                <Field label="Kicker" htmlFor="contact-kicker">
                  <input
                    id="contact-kicker"
                    className="adm-input"
                    value={websiteForm.contactKicker}
                    onChange={(event) =>
                      updateWebsite("contactKicker", event.target.value)
                    }
                    maxLength={60}
                  />
                </Field>
                <Field label="Heading" htmlFor="contact-heading">
                  <input
                    id="contact-heading"
                    className="adm-input"
                    value={websiteForm.contactHeading}
                    onChange={(event) =>
                      updateWebsite("contactHeading", event.target.value)
                    }
                    maxLength={120}
                  />
                </Field>
                <Field
                  label="Contact description"
                  htmlFor="contact-text"
                  className="adm-field-full"
                >
                  <textarea
                    id="contact-text"
                    className="adm-textarea"
                    rows={4}
                    value={websiteForm.contactText}
                    onChange={(event) =>
                      updateWebsite("contactText", event.target.value)
                    }
                    maxLength={1200}
                  />
                </Field>
                <Field
                  label="Footer text"
                  htmlFor="footer-text"
                  className="adm-field-full"
                >
                  <input
                    id="footer-text"
                    className="adm-input"
                    value={websiteForm.footerText}
                    onChange={(event) =>
                      updateWebsite("footerText", event.target.value)
                    }
                    maxLength={200}
                  />
                </Field>
              </div>
            </div>
          </section>

          <section className="adm-card">
            <div className="adm-card-head">
              <div className="adm-card-title-row">
                <span className="adm-card-icon">
                  <Palette size={18} />
                </span>
                <div>
                  <h2 className="adm-card-title">Marquee & project quote</h2>
                  <p className="adm-card-sub">
                    The scrolling ticker and the quote above your projects.
                  </p>
                </div>
              </div>
            </div>
            <div className="adm-card-body">
              <div className="adm-form-grid">
                <Field
                  label="Marquee items"
                  htmlFor="marquee-items"
                  className="adm-field-full"
                  hint="Separate each item with a comma."
                >
                  <input
                    id="marquee-items"
                    className="adm-input"
                    value={marqueeText}
                    onChange={(event) => setMarqueeText(event.target.value)}
                    placeholder="Stenography, Office Management, Digital Marketing"
                  />
                </Field>
                <Field
                  label="Project quote"
                  htmlFor="project-quote"
                  className="adm-field-full"
                >
                  <textarea
                    id="project-quote"
                    className="adm-textarea"
                    rows={3}
                    value={websiteForm.projectQuoteText}
                    onChange={(event) =>
                      updateWebsite("projectQuoteText", event.target.value)
                    }
                    maxLength={1200}
                  />
                </Field>
                <Field
                  label="Quote author"
                  htmlFor="project-quote-author"
                  className="adm-field-full"
                >
                  <input
                    id="project-quote-author"
                    className="adm-input"
                    value={websiteForm.projectQuoteAuthor}
                    onChange={(event) =>
                      updateWebsite("projectQuoteAuthor", event.target.value)
                    }
                    maxLength={160}
                  />
                </Field>
              </div>
            </div>
          </section>

          <section className="adm-card">
            <div className="adm-card-head">
              <div className="adm-card-title-row">
                <span className="adm-card-icon">
                  <Link2 size={18} />
                </span>
                <div>
                  <h2 className="adm-card-title">Social media links</h2>
                  <p className="adm-card-sub">
                    Shown as buttons in the About section.
                  </p>
                </div>
              </div>
            </div>
            <div className="adm-card-body">
              <SocialLinksEditor
                links={socialLinks}
                onChange={setSocialLinks}
              />
            </div>
          </section>

          <div className="adm-save-bar">
            <span>Save to publish these changes to the live portfolio.</span>
            <button
              type="submit"
              className="adm-btn adm-btn-primary"
              disabled={savingTab === "website"}
            >
              <Save size={16} />
              {savingTab === "website" ? "Saving…" : "Save website settings"}
            </button>
          </div>
        </form>
      ) : null}

      {activeTab === "seo" ? (
        <form className="adm-settings-panel" onSubmit={saveSeo}>
          <section className="adm-card">
            <div className="adm-card-head">
              <div className="adm-card-title-row">
                <span className="adm-card-icon">
                  <Search size={18} />
                </span>
                <div>
                  <h2 className="adm-card-title">Search engine optimisation</h2>
                  <p className="adm-card-sub">
                    The title and description shown in search results and link
                    previews.
                  </p>
                </div>
              </div>
            </div>
            <div className="adm-card-body">
              <div className="adm-seo-layout">
                <div className="adm-form-grid">
                  <Field
                    label="SEO title"
                    htmlFor="seo-title"
                    className="adm-field-full"
                    hint={`${seoForm.seoTitle.length} / 120 characters`}
                  >
                    <input
                      id="seo-title"
                      className="adm-input"
                      value={seoForm.seoTitle}
                      onChange={(event) =>
                        updateSeo("seoTitle", event.target.value)
                      }
                      maxLength={120}
                    />
                  </Field>
                  <Field
                    label="SEO description"
                    htmlFor="seo-description"
                    className="adm-field-full"
                    hint={`${seoForm.seoDescription.length} / 320 characters`}
                  >
                    <textarea
                      id="seo-description"
                      className="adm-textarea"
                      rows={4}
                      value={seoForm.seoDescription}
                      onChange={(event) =>
                        updateSeo("seoDescription", event.target.value)
                      }
                      maxLength={320}
                    />
                  </Field>
                </div>

                <div className="adm-seo-preview">
                  <span className="adm-seo-preview-label">Search preview</span>
                  <span className="adm-seo-preview-url">
                    {websiteForm.siteUrl || "https://your-site.com"}
                  </span>
                  <h3>{seoForm.seoTitle || "Your SEO title"}</h3>
                  <p>
                    {seoForm.seoDescription ||
                      "Your meta description will appear here. Write a short, inviting summary of your portfolio."}
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section className="adm-card">
            <div className="adm-card-head">
              <div className="adm-card-title-row">
                <span className="adm-card-icon">
                  <Palette size={18} />
                </span>
                <div>
                  <h2 className="adm-card-title">Website theme</h2>
                  <p className="adm-card-sub">
                    Choose the accent and paper palette used across the public
                    portfolio.
                  </p>
                </div>
              </div>
            </div>
            <div className="adm-card-body">
              <div className="adm-theme-grid" role="radiogroup" aria-label="Theme">
                {themes.map((theme) => (
                  <button
                    key={theme.id}
                    type="button"
                    role="radio"
                    aria-checked={seoForm.theme === theme.id}
                    className={`adm-theme-card ${seoForm.theme === theme.id ? "is-active" : ""}`.trim()}
                    onClick={() => updateSeo("theme", theme.id)}
                  >
                    <span className="adm-theme-swatches">
                      {theme.colors.map((color) => (
                        <span
                          key={color}
                          style={{ background: color }}
                          aria-hidden="true"
                        />
                      ))}
                    </span>
                    <span className="adm-theme-copy">
                      <strong>{theme.label}</strong>
                      <small>{theme.description}</small>
                    </span>
                    {seoForm.theme === theme.id ? (
                      <span className="adm-theme-check">
                        <Check size={14} />
                      </span>
                    ) : null}
                  </button>
                ))}
              </div>
            </div>
            <div className="adm-card-foot">
              <span className="adm-card-foot-note">
                Theme changes apply instantly when you save.
              </span>
              <button
                type="submit"
                className="adm-btn adm-btn-primary"
                disabled={savingTab === "seo"}
              >
                <Save size={16} />
                {savingTab === "seo" ? "Saving…" : "Save SEO & theme"}
              </button>
            </div>
          </section>
        </form>
      ) : null}

      {activeTab === "security" ? (
        <form className="adm-settings-panel" onSubmit={savePassword}>
          <section className="adm-card">
            <div className="adm-card-head">
              <div className="adm-card-title-row">
                <span className="adm-card-icon">
                  <KeyRound size={18} />
                </span>
                <div>
                  <h2 className="adm-card-title">Change password</h2>
                  <p className="adm-card-sub">
                    Use at least 8 characters with a letter and a number.
                  </p>
                </div>
              </div>
            </div>
            <div className="adm-card-body">
              <div className="adm-form-grid">
                <Field
                  label="Current password"
                  htmlFor="current-password"
                  className="adm-field-full"
                  required
                >
                  <input
                    id="current-password"
                    className="adm-input"
                    type="password"
                    autoComplete="current-password"
                    value={passwordForm.currentPassword}
                    onChange={(event) =>
                      updatePassword("currentPassword", event.target.value)
                    }
                    required
                  />
                </Field>
                <Field
                  label="New password"
                  htmlFor="new-password"
                  required
                  hint="Minimum 8 characters, including a letter and a number."
                >
                  <input
                    id="new-password"
                    className="adm-input"
                    type="password"
                    autoComplete="new-password"
                    value={passwordForm.newPassword}
                    onChange={(event) =>
                      updatePassword("newPassword", event.target.value)
                    }
                    minLength={8}
                    required
                  />
                </Field>
                <Field
                  label="Confirm new password"
                  htmlFor="confirm-password"
                  required
                >
                  <input
                    id="confirm-password"
                    className="adm-input"
                    type="password"
                    autoComplete="new-password"
                    value={passwordForm.confirmPassword}
                    onChange={(event) =>
                      updatePassword("confirmPassword", event.target.value)
                    }
                    minLength={8}
                    required
                  />
                </Field>
              </div>

              <div className="adm-security-note">
                <ShieldCheck size={18} />
                <div>
                  <strong>Session security</strong>
                  <p>
                    Changing your password signs out every other device. This
                    browser stays signed in with a fresh secure session.
                  </p>
                  <span>
                    Last password change:{" "}
                    {admin.passwordChangedAt
                      ? formatDate(admin.passwordChangedAt)
                      : "Initial password still in use"}
                  </span>
                </div>
              </div>
            </div>
            <div className="adm-card-foot">
              <span className="adm-card-foot-note">
                Signed in as {admin.email}
              </span>
              <button
                type="submit"
                className="adm-btn adm-btn-primary"
                disabled={savingTab === "security"}
              >
                <KeyRound size={16} />
                {savingTab === "security" ? "Updating…" : "Update password"}
              </button>
            </div>
          </section>
        </form>
      ) : null}
    </div>
  );
}
