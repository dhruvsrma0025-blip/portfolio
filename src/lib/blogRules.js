/**
 * Blog field rules shared by the admin panel, the public site and the server.
 *
 * Implements the "Blog Agent Fields Guide" (all 25 fields, sizes, AI rules,
 * image rules and the pre-publish checklist). Pure functions only — no DOM,
 * no database — so it can run in the browser and in Node.
 */

// --- Part 1/2/3: fixed option lists ----------------------------------------

export const BLOG_LANGUAGES = ["English", "Hindi", "Hinglish"];

/** Fixed category dropdown list (exactly one category per blog). */
export const BLOG_CATEGORIES = [
  "Web Development",
  "AI",
  "Video Editing",
  "Digital Marketing",
];

/** Publishing status (field 19). */
export const BLOG_STATUSES = ["draft", "scheduled", "published"];

// --- Size rules from the guide ---------------------------------------------

export const BLOG_LIMITS = {
  focusKeywordWordsMin: 2,
  focusKeywordWordsMax: 5,
  experienceNotesMin: 3,
  experienceNotesMax: 5,
  titleMin: 40,
  titleMax: 65,
  slugWordsMin: 3,
  slugWordsMax: 6,
  metaTitleMax: 60,
  metaDescriptionMin: 140,
  metaDescriptionMax: 160,
  excerptMax: 200,
  tagsMin: 3,
  tagsMax: 6,
  tagWordsMax: 3,
  altTextWordsMin: 5,
  altTextWordsMax: 15,
  contentWordsMin: 800,
  contentWordsMax: 1500,
  headingsMin: 5,
  headingsMax: 8,
  faqsMin: 3,
  faqsMax: 5,
  faqAnswerLinesMin: 2,
  faqAnswerLinesMax: 4,
  internalLinksMin: 2,
  internalLinksMax: 3,
  coverImageWidth: 1200,
  coverImageHeight: 630,
  coverImageMaxKb: 300,
};

// --- Field metadata (Part 1: all fields at a glance) -----------------------

/** Who fills each field: "you", "ai" (AI fills, you check) or "auto". */
export const BLOG_FIELDS = [
  { n: 1, key: "focusKeyword", label: "Focus Keyword", who: "you", size: "2–5 words" },
  { n: 2, key: "experienceNotes", label: "My Experience Notes", who: "you", size: "3–5 points" },
  { n: 3, key: "targetReader", label: "Target Reader", who: "you", size: "1 line" },
  { n: 4, key: "language", label: "Language", who: "you", size: "Select one" },
  { n: 5, key: "title", label: "Title", who: "ai", size: "40–65 characters" },
  { n: 6, key: "slug", label: "Slug", who: "ai", size: "3–6 words" },
  { n: 7, key: "metaTitle", label: "Meta Title", who: "ai", size: "Max 60 characters" },
  { n: 8, key: "metaDescription", label: "Meta Description", who: "ai", size: "140–160 characters" },
  { n: 9, key: "excerpt", label: "Excerpt (Short Summary)", who: "ai", size: "Max 200 characters" },
  { n: 10, key: "category", label: "Category", who: "you", size: "Exactly 1" },
  { n: 11, key: "tags", label: "Tags", who: "ai", size: "3–6 tags" },
  { n: 12, key: "coverImage", label: "Cover Image", who: "you", size: "1 image" },
  { n: 13, key: "imageAlt", label: "Image Alt Text", who: "ai", size: "1 short sentence" },
  { n: 14, key: "content", label: "Blog Content", who: "ai", size: "800–1500 words" },
  { n: 15, key: "headings", label: "Headings (H2, H3)", who: "ai", size: "5–8 main headings" },
  { n: 16, key: "faqs", label: "FAQs", who: "ai", size: "3–5 questions" },
  { n: 17, key: "internalLinks", label: "Internal Links", who: "ai", size: "2–3 links" },
  { n: 18, key: "factsToCheck", label: "Facts to Check list", who: "ai", size: "All numbers and facts" },
  { n: 19, key: "status", label: "Status", who: "you", size: "Draft / Scheduled / Published" },
  { n: 20, key: "factsChecked", label: "Facts Checked (tick box)", who: "you", size: "Must tick before publish" },
  { n: 21, key: "noindex", label: "Hide from Google (on/off)", who: "you", size: "Off by default" },
  { n: 22, key: "authorName", label: "Author Name", who: "auto", size: "—" },
  { n: 23, key: "dates", label: "Publish Date & Updated Date", who: "auto", size: "—" },
  { n: 24, key: "readingTime", label: "Reading Time", who: "auto", size: "e.g. 5 min read" },
  { n: 25, key: "canonicalUrl", label: "Canonical URL", who: "auto", size: "Post's own link" },
];

// --- Small helpers ----------------------------------------------------------

const WORD_PATTERN = /[\p{L}\p{N}][\p{L}\p{N}'-]*/gu;

export function wordCount(text) {
  if (typeof text !== "string" || !text.trim()) return 0;
  const matches = text.match(WORD_PATTERN);
  return matches ? matches.length : 0;
}

/** Reading time = words ÷ 200, e.g. "5 min read" (field 24). */
export function readingTimeMinutes(text) {
  return Math.max(1, Math.ceil(wordCount(text) / 200));
}

export function readingTimeLabel(text) {
  return `${readingTimeMinutes(text)} min read`;
}

/** URL-safe slug: small letters, numbers and hyphens only (field 6). */
export function slugify(value) {
  return String(value || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");
}

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** Small words removed from slugs (field 6 rule). */
const SLUG_STOP_WORDS = new Set(["a", "an", "and", "the", "of", "to", "in", "on", "for", "with", "is", "it"]);

export function isValidSlug(slug) {
  return typeof slug === "string" && SLUG_PATTERN.test(slug);
}

/** Build a clean slug from text, dropping small words, 3–6 words. */
export function buildSlug(text, maxWords = BLOG_LIMITS.slugWordsMax) {
  const words = slugify(text)
    .split("-")
    .filter((word) => word && !SLUG_STOP_WORDS.has(word));
  return words.slice(0, maxWords).join("-");
}

export function canonicalUrlFor(siteUrl, slug) {
  const base = String(siteUrl || "").replace(/\/+$/, "");
  return slug ? `${base}/blog/${slug}` : base;
}

function normalizeWords(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9\p{L}\p{N}]+/gu, " ")
    .trim();
}

/** Small words ignored when matching keywords (guide: keyword matching). */
const KEYWORD_STOP_WORDS = new Set([
  ...SLUG_STOP_WORDS,
  "how", "what", "why", "when", "where", "who", "which", "do", "does", "can", "should", "is", "are", "i",
]);

function keywordWords(keyword) {
  return normalizeWords(keyword).split(" ").filter((word) => word && !KEYWORD_STOP_WORDS.has(word));
}

/**
 * Keyword present in text. Matches the exact phrase OR every significant
 * keyword word as a whole word (ignoring small words like a/the/to/how).
 */
export function containsKeyword(text, keyword) {
  const haystack = ` ${normalizeWords(text)} `;
  const key = normalizeWords(keyword);
  if (!key) return false;
  if (haystack.includes(` ${key} `)) return true;
  const words = keywordWords(keyword);
  if (!words.length) return haystack.includes(key);
  return words.every((word) => haystack.includes(` ${word} `));
}

/** First N "lines" (sentences/paragraphs) of the content. */
function firstLines(text, count = 3) {
  return String(text || "").split(/\n+|(?<=[.!?])\s+/).slice(0, count).join(" ");
}

/** Headings found in markdown content: { level, text }[]. */
export function extractHeadings(markdown) {
  const headings = [];
  for (const line of String(markdown || "").split(/\r?\n/)) {
    const match = line.match(/^(#{1,4})\s+(.+?)\s*#*\s*$/);
    if (!match) continue;
    const level = match[1].length;
    // Skip H1 inside content — the title is the only H1.
    headings.push({ level: level === 1 ? 2 : level, text: match[2].trim(), rawLevel: level });
  }
  return headings;
}

/** Images referenced in markdown `![alt](src)` plus raw <img> tags. */
export function extractContentImages(markdown) {
  const images = [];
  const text = String(markdown || "");
  const md = /!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
  let match;
  while ((match = md.exec(text))) images.push({ alt: match[1].trim(), src: match[2].trim() });
  const html = /<img\b[^>]*>/gi;
  while ((match = html.exec(text))) {
    const tag = match[0];
    const src = (tag.match(/\bsrc=["']([^"']+)["']/i) || [])[1] || "";
    const alt = (tag.match(/\balt=["']([^"']*)["']/i) || [])[1] || "";
    if (src) images.push({ alt: alt.trim(), src: src.trim() });
  }
  return images;
}

/** Internal links in markdown content + explicit internalLinks field. */
export function extractInternalLinks(markdown, post) {
  const links = [];
  const re = /\[([^\]]+)\]\(([^)\s]+)\)/g;
  let match;
  while ((match = re.exec(String(markdown || "")))) {
    if (match[2].startsWith("/blog/")) links.push({ label: match[1].trim(), href: match[2].trim() });
  }
  for (const link of Array.isArray(post?.internalLinks) ? post.internalLinks : []) {
    if (link && typeof link.href === "string") links.push({ label: String(link.label || ""), href: link.href.trim() });
  }
  const seen = new Set();
  return links.filter((link) => {
    const key = `${link.label}|${link.href}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// --- Part 6: checklist before publishing ------------------------------------

function headingStructureOk(headings) {
  let sawH2 = false;
  for (const heading of headings) {
    if (heading.level === 2) sawH2 = true;
    if (heading.level === 3 && !sawH2) return false; // H3 inside an H2; never jump to H4
    if (heading.level > 3) return false; // H4+ not allowed inside content
    if (heading.rawLevel === 1) return false; // no H1 inside content
  }
  return true;
}

/**
 * Build the full "Checklist before publishing" (Part 6) for a post.
 * `context.publishedSlugs` — slugs of other published blogs for link checks.
 * `context.siteUrl` — site origin for canonical checks.
 */
export function blogSeoChecklist(post, context = {}) {
  const p = post || {};
  const keyword = String(p.focusKeyword || "").trim();
  const title = String(p.title || "");
  const slug = String(p.slug || "");
  const metaTitle = String(p.metaTitle || "");
  const metaDescription = String(p.metaDescription || "");
  const content = String(p.content || "");
  const headings = extractHeadings(content);
  const h2s = headings.filter((h) => h.level === 2);
  const images = extractContentImages(content);
  const facts = Array.isArray(p.factsToCheck) ? p.factsToCheck : [];
  const factText = (item) => (typeof item === "string" ? item : String(item?.text || ""));
  const factChecked = (item) => (typeof item === "string" ? false : Boolean(item?.checked));
  const publishedSlugs = new Set((context.publishedSlugs || []).filter((s) => s !== slug));
  const internalLinks = extractInternalLinks(content, p);
  const internalOk = internalLinks.filter((l) => l.href.startsWith("/blog/"));
  const words = wordCount(content);
  const titleLen = title.length;

  const keywordInFirstLines = containsKeyword(firstLines(content, 3), keyword);
  const keywordInH2 = h2s.some((h) => containsKeyword(h.text, keyword));
  const keywordInMeta = containsKeyword(metaDescription, keyword);

  const checks = [
    {
      id: "keyword-placement",
      label: "Focus keyword is in the title, slug, first 2–3 lines, one H2 and meta description",
      ok: Boolean(keyword) && containsKeyword(title, keyword) && containsKeyword(slug.replace(/-/g, " "), keyword) && keywordInFirstLines && keywordInH2 && keywordInMeta,
    },
    { id: "meta-title-length", label: "Meta title is 60 characters or less", ok: metaTitle.length > 0 && metaTitle.length <= BLOG_LIMITS.metaTitleMax },
    { id: "meta-description-length", label: "Meta description is 140–160 characters", ok: metaDescription.length >= BLOG_LIMITS.metaDescriptionMin && metaDescription.length <= BLOG_LIMITS.metaDescriptionMax },
    { id: "slug-short", label: "Slug is short, small letters, hyphens only, and unique", ok: isValidSlug(slug) && slug.split("-").filter(Boolean).length >= BLOG_LIMITS.slugWordsMin && slug.split("-").filter(Boolean).length <= BLOG_LIMITS.slugWordsMax && !context.slugTaken },
    { id: "word-count", label: "Blog is at least 800 words", ok: words >= BLOG_LIMITS.contentWordsMin },
    { id: "headings", label: "Only one H1 (the title). Headings go H2 → H3.", ok: h2s.length >= 1 && headingStructureOk(headings) },
    { id: "cover-image", label: "Cover image added, and every image has alt text", ok: Boolean(String(p.coverImage || "").trim()) && String(p.imageAlt || "").trim().length > 0 && images.every((img) => img.alt.length > 0) },
    { id: "internal-links", label: "2–3 internal links added, and all of them open", ok: internalOk.length >= BLOG_LIMITS.internalLinksMin && internalOk.length <= BLOG_LIMITS.internalLinksMax && internalOk.every((l) => publishedSlugs.has(l.href.replace(/^\/blog\//, "").replace(/\/+$/, ""))) },
    { id: "faqs", label: "3–5 FAQs added", ok: Array.isArray(p.faqs) && p.faqs.length >= BLOG_LIMITS.faqsMin && p.faqs.length <= BLOG_LIMITS.faqsMax },
    { id: "experience", label: "My experience is in the blog, and it is true", ok: Array.isArray(p.experienceNotes) && p.experienceNotes.filter(Boolean).length >= BLOG_LIMITS.experienceNotesMin },
    { id: "facts-checked-list", label: "Every item in “Facts to Check” is checked", ok: facts.length === 0 || facts.every(factChecked) },
    { id: "read-once", label: "I read the full blog once. No strange lines.", ok: Boolean(p.factsChecked) },
    { id: "image-source", label: "Image is mine or from a free site", ok: Boolean(String(p.coverImage || "").trim()) },
    { id: "facts-checked", label: "“Facts Checked” box is ticked", ok: Boolean(p.factsChecked) },
    { id: "title", label: "Title is 40–65 characters and includes the focus keyword", ok: titleLen >= BLOG_LIMITS.titleMin && titleLen <= BLOG_LIMITS.titleMax && containsKeyword(title, keyword) },
  ];

  const factsCheckedItems = facts.filter(factChecked).length;
  return {
    checks,
    okCount: checks.filter((c) => c.ok).length,
    total: checks.length,
    words,
    readingTime: readingTimeLabel(content),
    factsCheckedItems,
    factsTotal: facts.length,
    factTexts: facts.map(factText),
  };
}

/** Part 4 image rules reminder text. */
export const BLOG_IMAGE_RULES = [
  "Only JPG, PNG or WEBP.",
  "Images are made smaller automatically before uploading (under 300 KB).",
  `Cover image best size: ${BLOG_LIMITS.coverImageWidth} × ${BLOG_LIMITS.coverImageHeight} pixels, under ${BLOG_LIMITS.coverImageMaxKb} KB.`,
  "Uploaded images are stored in image storage; only the link is saved in the database. Never store image data in the database.",
  "Paste-image-link option: link must start with https:// and open only the image, not a full web page.",
  "Linked images are not downloaded or stored; show a placeholder if the other site removes the image.",
  "Use only your own photos or free sites (Unsplash, Pexels, Pixabay).",
  "Every image needs alt text.",
];
