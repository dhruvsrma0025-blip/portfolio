/**
 * Pure SEO helpers shared by the runtime `applySeo` and the build-time
 * prerenderer. Nothing here touches `document`; `window` is only read
 * defensively for origin/protocol fallbacks so it is safe in Node.
 */
import fallbackPortfolio from "../data/portfolio";

export const PERSON_JSON_LD_ID = "portfolio-person-jsonld";

/** Default social-share card served from `public/`. */
export const DEFAULT_OG_IMAGE = "/og-image.jpg";
export const OG_LOCALE = "en_US";

export function trimSlashes(value) {
  return String(value || "").trim().replace(/\/+$/, "");
}

/** Normalize a site URL: trim, strip query/hash and trailing slashes. */
export function normalizeSiteUrl(url) {
  const value = String(url || "").trim();
  if (!value) return "";
  try {
    const parsed = new URL(value);
    parsed.hash = "";
    parsed.search = "";
    return trimSlashes(parsed.href);
  } catch {
    return trimSlashes(value.replace(/[?#].*$/, ""));
  }
}

function detectOrigin() {
  try {
    return globalThis.window?.location?.origin || "";
  } catch {
    return "";
  }
}

function detectProtocol() {
  try {
    return globalThis.window?.location?.protocol || "https:";
  } catch {
    return "https:";
  }
}

export function originBase(origin) {
  return trimSlashes(origin ?? detectOrigin());
}

/** Resolve a possibly-relative asset path against the site base. */
export function absoluteUrl(base, path, protocol) {
  const value = String(path || "").trim();
  if (!value) return "";
  if (/^https?:\/\//i.test(value)) return value;
  if (value.startsWith("//")) return `${protocol || detectProtocol()}${value}`;
  if (/^data:/i.test(value)) return "";
  const root = base || originBase();
  if (!root) return value;
  return `${root}${value.startsWith("/") ? "" : "/"}${value}`;
}

/** Normalize a pathname: leading slash, no query/hash, no trailing slash. */
export function normalizePath(path) {
  let p = String(path || "/").trim();
  p = p.replace(/[?#].*$/, "");
  if (!p.startsWith("/")) p = `/${p}`;
  p = p.replace(/\/+$/, "");
  return p === "" ? "/" : p;
}

/** Canonical URL for the current page (default site root). */
export function getCanonicalUrl(siteUrl, origin, path = "/") {
  const base = siteUrl || originBase(origin);
  if (!base) return "";
  const p = normalizePath(path);
  return `${base}${p === "/" ? "/" : p}`;
}

function currentPath() {
  try {
    return globalThis.window?.location?.pathname || "/";
  } catch {
    return "/";
  }
}

/** schema.org Person JSON-LD built from the live portfolio content. */
export function buildPersonJsonLd(data, siteUrl, canonicalUrl) {
  const profile = data?.profile || fallbackPortfolio.profile;
  const settings = data?.settings || fallbackPortfolio.settings;
  const name = String(profile.name || "").trim();
  if (!name) return null;

  const person = {
    "@context": "https://schema.org",
    "@type": "Person",
    name,
  };

  // The Person entity is the whole site, so its URL/@id stay at the site root
  // regardless of which page this JSON-LD appears on.
  const personBase = siteUrl ? `${trimSlashes(siteUrl)}/` : canonicalUrl;
  if (personBase) {
    person.url = personBase;
    person["@id"] = `${personBase}#person`;
  }

  const jobTitle = String(profile.role || "").trim();
  if (jobTitle) person.jobTitle = jobTitle;

  const description = String(profile.intro || settings?.seoDescription || "").trim();
  if (description) person.description = description;

  const email = String(profile.email || "").trim();
  if (email) person.email = email;

  const telephone = String(profile.phone || "").trim();
  if (telephone) person.telephone = telephone;

  const image = absoluteUrl(siteUrl, profile.heroImage || profile.aboutImage);
  if (image) person.image = image;

  const socialLinks = Array.isArray(data?.socialLinks)
    ? data.socialLinks
    : fallbackPortfolio.socialLinks || [];
  const sameAs = Array.from(
    new Set(
      socialLinks
        .map((link) => String(link?.url || "").trim())
        .filter((url) => /^https?:\/\//i.test(url)),
    ),
  );
  if (sameAs.length) person.sameAs = sameAs;

  const skills = Array.isArray(data?.skills) ? data.skills : [];
  const knowsAbout = Array.from(
    new Set(
      skills
        .map((skill) => (typeof skill === "string" ? skill : skill?.name || "").trim())
        .filter(Boolean),
    ),
  );
  if (knowsAbout.length) person.knowsAbout = knowsAbout;

  return person;
}

/** Serialize JSON-LD safely so string values can't break out of the script. */
export function serializeJsonLd(value) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

/**
 * Compute every SEO value (title, description, canonical, share image,
 * JSON-LD) for a portfolio payload. `origin` is the page origin fallback
 * used when `profile.siteUrl` is empty (pass "" in Node).
 */
export function buildSeoModel(data, origin = "", options = {}) {
  const profile = data?.profile || fallbackPortfolio.profile;
  const settings = data?.settings || fallbackPortfolio.settings;

  const title = settings?.seoTitle || `${profile.name} — ${profile.role}`;
  const description = settings?.seoDescription || "";

  const siteUrl =
    normalizeSiteUrl(profile.siteUrl) || originBase(origin);
  const canonicalUrl = getCanonicalUrl(siteUrl, origin, options.path || "/");

  // Open Graph image = the hero-section image, resolved to an absolute URL.
  const ogImageSource =
    profile.heroImage ||
    profile.aboutImage ||
    profile.ogImage ||
    settings?.ogImage ||
    DEFAULT_OG_IMAGE;
  const ogImage = absoluteUrl(siteUrl || originBase(origin), ogImageSource);
  const ogImageAlt = title;

  const person = buildPersonJsonLd(data, siteUrl, canonicalUrl);

  return {
    title,
    description,
    siteUrl,
    canonicalUrl,
    siteName: profile.name || title,
    ogImage,
    ogImageAlt,
    ogLocale: OG_LOCALE,
    person,
    theme: settings?.theme || "crimson",
  };
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function metaTag(attribute, name, content) {
  if (content === "" || content == null) return "";
  return `<meta ${attribute}="${escapeHtml(name)}" content="${escapeHtml(content)}" />`;
}

/**
 * Build a complete, static `<head>` SEO fragment (title + description +
 * canonical + Open Graph + Twitter + JSON-LD) for prerendered HTML.
 */
export function renderSeoHeadHtml(data, origin = "") {
  const m = buildSeoModel(data, origin);
  const lines = [
    `<title>${escapeHtml(m.title)}</title>`,
    metaTag("name", "description", m.description),
    metaTag("name", "robots", "index, follow"),
    `<link rel="canonical" href="${escapeHtml(m.canonicalUrl)}" />`,
    `<link rel="sitemap" type="application/xml" title="Sitemap" href="${escapeHtml(m.siteUrl ? `${m.siteUrl}/sitemap.xml` : "/sitemap.xml")}" />`,

    // Open Graph
    metaTag("property", "og:type", "website"),
    metaTag("property", "og:site_name", m.siteName),
    metaTag("property", "og:title", m.title),
    metaTag("property", "og:description", m.description),
    metaTag("property", "og:url", m.canonicalUrl),
    metaTag("property", "og:locale", m.ogLocale),
    metaTag("property", "og:image", m.ogImage),
    metaTag("property", "og:image:secure_url", m.ogImage),
    metaTag("property", "og:image:alt", m.ogImageAlt),

    // Twitter
    metaTag("name", "twitter:card", "summary_large_image"),
    metaTag("name", "twitter:title", m.title),
    metaTag("name", "twitter:description", m.description),
    metaTag("name", "twitter:image", m.ogImage),
    metaTag("name", "twitter:image:alt", m.ogImageAlt),
  ].filter(Boolean);

  if (m.person) {
    lines.push(
      `<script type="application/ld+json" id="${PERSON_JSON_LD_ID}">${serializeJsonLd(m.person)}</script>`,
    );
  }

  return lines.join("\n    ");
}
