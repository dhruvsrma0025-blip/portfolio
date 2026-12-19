/**
 * Blog Agent — in-app AI writing agent for the admin panel.
 *
 * Implements the "Blog Agent Fields Guide": every field, size rule, image rule
 * and AI rule (Part 5), the outline-first workflow, per-field regeneration and
 * the "Check My Blog" pass. The agent only ever returns suggestions; it never
 * writes to the database and ALWAYS leaves the blog as a Draft. Publishing is
 * a manual, human step gated on "Facts Checked".
 *
 * The agent talks to any OpenAI-compatible chat-completions endpoint.
 * Configure with server-only env vars (never prefix with VITE_):
 *   BLOG_AGENT_API_KEY   — API key for the LLM provider (required to enable AI)
 *   BLOG_AGENT_BASE_URL  — default https://api.openai.com/v1
 *   BLOG_AGENT_MODEL     — model name at that provider (required if no default)
 */

import { BLOG_CATEGORIES, BLOG_LANGUAGES, BLOG_LIMITS, slugify } from "../src/lib/blogRules.js";
import { BLOG_ID } from "../server/config.js";
import { fail } from "../server/validation.js";

const API_KEY = process.env.BLOG_AGENT_API_KEY || "";
const BASE_URL = (process.env.BLOG_AGENT_BASE_URL || "https://api.openai.com/v1").replace(/\/+$/, "");
const MODEL = process.env.BLOG_AGENT_MODEL || "";
const TIMEOUT_MS = Number(process.env.BLOG_AGENT_TIMEOUT_MS || 90000);

export function isBlogAgentConfigured() {
  return Boolean(API_KEY && MODEL);
}

export function blogAgentStatus() {
  // Never expose the API key (or provider endpoint); just whether AI is ready.
  // blogId is a public route id, not a secret; null when unset.
  return { configured: isBlogAgentConfigured(), blogId: BLOG_ID || null };
}

// ---------------------------------------------------------------------------
// Part 5: rules the AI must follow (embedded in every system prompt)
// ---------------------------------------------------------------------------

export const BLOG_AGENT_RULES = [
  "Never make up facts: no fake numbers, studies, quotes, prices or dates.",
  "Put every number and fact in the 'Facts to Check' list (field 18).",
  "Stay on topic. Do not mix things from other subjects.",
  "Use Indian units: metres, kg, ₹.",
  "Use the writer's Experience Notes. Never invent experiences.",
  "Write for the reader. Never talk to the writer inside the blog.",
  `Follow every length rule: title ${BLOG_LIMITS.titleMin}–${BLOG_LIMITS.titleMax} chars; slug ${BLOG_LIMITS.slugWordsMin}–${BLOG_LIMITS.slugWordsMax} words; meta title max ${BLOG_LIMITS.metaTitleMax} chars; meta description ${BLOG_LIMITS.metaDescriptionMin}–${BLOG_LIMITS.metaDescriptionMax} chars; excerpt max ${BLOG_LIMITS.excerptMax} chars; ${BLOG_LIMITS.tagsMin}–${BLOG_LIMITS.tagsMax} tags (1–${BLOG_LIMITS.tagWordsMax} words each, small letters, reuse old tags); alt text 1 short sentence (5–15 words); content ${BLOG_LIMITS.contentWordsMin}–${BLOG_LIMITS.contentWordsMax} words; ${BLOG_LIMITS.headingsMin}–${BLOG_LIMITS.headingsMax} H2 headings, H3 only where needed; ${BLOG_LIMITS.faqsMin}–${BLOG_LIMITS.faqsMax} FAQs, answers 2–4 lines; ${BLOG_LIMITS.internalLinksMin}–${BLOG_LIMITS.internalLinksMax} internal links.`,
  "Put the focus keyword in: title, slug, first 2–3 lines, one H2 and meta description. Do not repeat it too much.",
  "Only one H1 (the title). Content headings go H2 → H3, never H1 and never H4+.",
  "Start content with a short intro (2–3 lines) containing the focus keyword; short paragraphs (2–4 lines); bullets where helpful; end with a short conclusion.",
  "Include the writer's Experience Notes in at least 2 places in the content.",
  "Internal links only from the real published blogs list provided. Never invent a link. Link targets must start with /blog/.",
  "No clickbait, no false promises.",
  "Show the outline first; write the full blog only after the outline is approved.",
  "Always output a Draft. Never publish.",
  `Write in one language only (${BLOG_LANGUAGES.join(" / ")}); do not mix two languages in one post.`,
  `Choose exactly one category from the fixed list: ${BLOG_CATEGORIES.join(", ")}. Never invent a new category.`,
  "Slug: small letters (a–z), numbers, hyphens; no spaces/capitals/special signs; include focus keyword; remove small words (a, the, of, to, in); unique; never change after publishing.",
  "Meta title format: Blog Title | Author Name.",
  `Image alt text: required for every image; describe what is in the image; no keyword stuffing. Cover image best ${BLOG_LIMITS.coverImageWidth}x${BLOG_LIMITS.coverImageHeight}, under ${BLOG_LIMITS.coverImageMaxKb} KB; only JPG/PNG/WEBP.`,
];

const SYSTEM_PROMPT = `You are the Blog Agent inside a portfolio admin panel. You help the writer produce a complete, honest, SEO-friendly blog post in markdown.

Rules you MUST follow:
${BLOG_AGENT_RULES.map((rule, index) => `${index + 1}. ${rule}`).join("\n")}

Facts to Check: after writing, list every number, name, date, measurement, price and factual claim as separate items in 'factsToCheck' (objects {"text": "...", "checked": false}); the human will verify each. Mark nothing as checked yourself.

Output STRICT JSON only, no prose, matching exactly the requested schema. Never include keys outside the schema.`;

// ---------------------------------------------------------------------------
// Input collection — everything the agent needs (Part 2)
// ---------------------------------------------------------------------------

function str(value, max = 4000) {
  return typeof value === "string" ? value.slice(0, max).trim() : "";
}

function strList(value, maxItems = 10, maxLength = 300) {
  if (!Array.isArray(value)) return [];
  return value.map((item) => str(item, maxLength)).filter(Boolean).slice(0, maxItems);
}

/** Normalize incoming writer input + known published links for prompts. */
export function agentContext(body, publishedSlugs = []) {
  const input = body && typeof body === "object" ? body : {};
  const publishedLinks = publishedSlugs
    .filter(Boolean)
    .map((slug) => `/blog/${slug}`)
    .slice(0, 50);

  const current = input.current && typeof input.current === "object" ? input.current : input;

  return {
    focusKeyword: str(input.focusKeyword ?? current.focusKeyword, 120),
    experienceNotes: strList(input.experienceNotes ?? current.experienceNotes, 10, 400),
    targetReader: str(input.targetReader ?? current.targetReader, 400),
    language: BLOG_LANGUAGES.includes(str(input.language ?? current.language)) ? str(input.language ?? current.language) : "English",
    category: str(input.category ?? current.category, 60),
    title: str(current.title, 300),
    slug: str(current.slug, 200),
    metaTitle: str(current.metaTitle, 200),
    metaDescription: str(current.metaDescription, 400),
    excerpt: str(current.excerpt, 400),
    tags: strList(current.tags, 10, 60),
    content: str(current.content, 60000),
    imageAlt: str(current.imageAlt, 300),
    faqs: Array.isArray(current.faqs) ? current.faqs.slice(0, 10) : [],
    outline: Array.isArray(input.outline) ? input.outline.slice(0, 30) : [],
    approvedOutline: Array.isArray(input.approvedOutline) ? input.approvedOutline.slice(0, 30) : [],
    publishedLinks,
    authorName: str(input.authorName ?? current.authorName, 120),
    // Which blog this targets. Request value wins; otherwise BLOG_ID env; else "".
    blogId: requestBlogId(input, current) || BLOG_ID,
  };
}

/** Pull a blog id from the request (top-level or current), as a trimmed string. */
function requestBlogId(input, current) {
  const raw = input.blogId ?? input.id ?? current.blogId ?? current.id;
  if (raw === undefined || raw === null) return "";
  return String(raw).trim().slice(0, 60);
}

// ---------------------------------------------------------------------------
// LLM plumbing
// ---------------------------------------------------------------------------

function extractJson(text) {
  if (typeof text !== "string") return null;
  let body = text.trim();
  const fence = body.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) body = fence[1].trim();
  try {
    return JSON.parse(body);
  } catch {
    const start = body.indexOf("{");
    const end = body.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(body.slice(start, end + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

async function chatJson(task, ctx, schemaHint) {
  if (!isBlogAgentConfigured()) {
    fail(503, "Blog Agent AI is not configured. Set BLOG_AGENT_API_KEY (and BLOG_AGENT_MODEL) on the server. Manual editing works without it.", "BLOG_AGENT_NOT_CONFIGURED");
  }

  const user = `Task: ${task}

Writer input:
${JSON.stringify(
    {
      focusKeyword: ctx.focusKeyword,
      myExperienceNotes: ctx.experienceNotes,
      targetReader: ctx.targetReader,
      language: ctx.language,
      category: ctx.category,
      authorName: ctx.authorName,
      ...(ctx.blogId ? { currentBlogId: ctx.blogId } : {}),
      ...(ctx.title ? { currentTitle: ctx.title } : {}),
      ...(ctx.slug ? { currentSlug: ctx.slug } : {}),
      ...(ctx.metaTitle ? { currentMetaTitle: ctx.metaTitle } : {}),
      ...(ctx.metaDescription ? { currentMetaDescription: ctx.metaDescription } : {}),
      ...(ctx.excerpt ? { currentExcerpt: ctx.excerpt } : {}),
      ...(ctx.tags?.length ? { currentTags: ctx.tags } : {}),
      ...(ctx.content ? { currentContent: ctx.content } : {}),
      ...(ctx.imageAlt ? { currentImageAlt: ctx.imageAlt } : {}),
      ...(ctx.faqs?.length ? { currentFaqs: ctx.faqs } : {}),
      ...(ctx.outline?.length ? { outline: ctx.outline } : {}),
      ...(ctx.approvedOutline?.length ? { approvedOutline: ctx.approvedOutline } : {}),
    },
    null,
    2,
  )}

Real published blogs you may link to (use ONLY these exact targets for internal links; pick 2–3; never invent links):
${ctx.publishedLinks.length ? ctx.publishedLinks.map((l) => `- ${l}`).join("\n") : "- (none yet — then use no internal links and return an empty list)"}

Return JSON matching exactly this schema:
${schemaHint}`;

  let response;
  try {
    response = await fetch(`${BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${API_KEY}`,
      },
      body: JSON.stringify({
        model: MODEL,
        temperature: 0.4,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: user },
        ],
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    fail(502, `Blog Agent could not reach the AI provider: ${error?.message || "network error"}`);
  }

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    fail(502, `AI provider error (${response.status}). ${detail.slice(0, 300)}`);
  }

  const data = await response.json().catch(() => null);
  const content = data?.choices?.[0]?.message?.content;
  const parsed = extractJson(content);
  if (!parsed || typeof parsed !== "object") {
    fail(502, "Blog Agent returned invalid output. Please try again.");
  }
  return parsed;
}

// ---------------------------------------------------------------------------
// Output sanitizing — enforce the rules on whatever the model returned
// ---------------------------------------------------------------------------

function cleanText(value, max) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function cleanTags(value) {
  const tags = Array.isArray(value) ? value : [];
  const seen = new Set();
  const out = [];
  for (const tag of tags) {
    const t = cleanText(String(tag), 60).toLowerCase().replace(/^#+/, "").replace(/\s+/g, " ").trim();
    if (!t || seen.has(t)) continue;
    seen.add(t);
    out.push(t);
    if (out.length >= BLOG_LIMITS.tagsMax) break;
  }
  return out;
}

/** Internal links ONLY to real published blogs; never invent links. */
function cleanInternalLinks(value, publishedLinks) {
  const allowed = new Set(publishedLinks.map((l) => l.replace(/\/+$/, "")));
  const list = Array.isArray(value) ? value : [];
  const out = [];
  for (const link of list) {
    if (!link || typeof link !== "object") continue;
    let href = cleanText(link.href, 300);
    if (!href) continue;
    if (!href.startsWith("/blog/")) continue; // only internal blog links
    href = href.replace(/\/+$/, "");
    if (!allowed.has(href)) continue; // never invent a link
    const label = cleanText(link.label, 120) || href.replace(/^\/blog\//, "");
    out.push({ label, href });
    if (out.length >= BLOG_LIMITS.internalLinksMax) break;
  }
  return out;
}

function cleanFaqs(value) {
  const list = Array.isArray(value) ? value : [];
  return list
    .map((item) => ({
      question: cleanText(item?.question ?? item?.q, 300),
      answer: cleanText(item?.answer ?? item?.a, 1500),
    }))
    .filter((item) => item.question && item.answer)
    .slice(0, BLOG_LIMITS.faqsMax);
}

function cleanFactsToCheck(value) {
  const list = Array.isArray(value) ? value : [];
  const out = [];
  for (const item of list) {
    const text = cleanText(typeof item === "string" ? item : item?.text, 400);
    if (!text) continue;
    out.push({ text, checked: false }); // AI never marks a fact as checked
  }
  return out.slice(0, 60);
}

function cleanOutline(value) {
  const list = Array.isArray(value) ? value : [];
  return list
    .map((item) => ({
      level: Number(item?.level) === 3 ? 3 : 2,
      text: cleanText(item?.text ?? item?.title ?? item?.heading, 200),
      note: cleanText(item?.note, 400),
    }))
    .filter((item) => item.text)
    .slice(0, 30);
}

// ---------------------------------------------------------------------------
// Agent actions
// ---------------------------------------------------------------------------

const AI_FILLABLE_FIELDS = [
  "title", "slug", "metaTitle", "metaDescription", "excerpt",
  "tags", "imageAlt", "content", "faqs", "internalLinks", "factsToCheck", "category",
];

export async function agentOutline(ctx) {
  const result = await chatJson(
    "Create the heading plan (outline) for the full blog. Show it BEFORE writing the full blog; the human must approve it. " +
      `Produce ${BLOG_LIMITS.headingsMin}–${BLOG_LIMITS.headingsMax} main H2 headings; add H3 sub-headings only where needed; never use H1. ` +
      "Put the focus keyword in at least one H2. Intro and conclusion are outside the outline.",
    ctx,
    `{ "outline": [ { "level": 2, "text": "...", "note": "what this section covers" } ] }`,
  );
  return { outline: cleanOutline(result.outline) };
}

export async function agentWriteFullBlog(ctx) {
  const approved = ctx.approvedOutline?.length ? ctx.approvedOutline : ctx.outline;
  const withOutline = { ...ctx, approvedOutline: approved };
  const result = await chatJson(
    "Write the full blog now, in markdown, following the APPROVED outline exactly. " +
      `Content ${BLOG_LIMITS.contentWordsMin}–${BLOG_LIMITS.contentWordsMax} words. ` +
      "Then fill every SEO field per the schema. Also give 3 title options in 'titleOptions'. " +
      "Do NOT publish; this is a Draft.",
    withOutline,
    `{
  "title": "...", "titleOptions": ["...","...","..."], "slug": "...",
  "metaTitle": "...", "metaDescription": "...", "excerpt": "...",
  "tags": ["..."], "imageAlt": "...",
  "content": "markdown with ## H2 / ### H3 ...",
  "faqs": [ { "question": "...", "answer": "..." } ],
  "internalLinks": [ { "label": "...", "href": "/blog/..." } ],
  "factsToCheck": [ { "text": "...", "checked": false } ],
  "category": "..."
}`,
  );

  const title = cleanText(result.title, BLOG_LIMITS.titleMax + 40);
  const slug = slugify(cleanText(result.slug, 200)) || slugify(title);
  const category = BLOG_CATEGORIES.includes(cleanText(result.category, 60)) ? cleanText(result.category, 60) : ctx.category;

  return {
    title,
    titleOptions: (Array.isArray(result.titleOptions) ? result.titleOptions : [])
      .map((t) => cleanText(t, BLOG_LIMITS.titleMax + 40)).filter(Boolean).slice(0, 3),
    slug,
    metaTitle: cleanText(result.metaTitle, BLOG_LIMITS.metaTitleMax),
    metaDescription: cleanText(result.metaDescription, BLOG_LIMITS.metaDescriptionMax),
    excerpt: cleanText(result.excerpt, BLOG_LIMITS.excerptMax),
    tags: cleanTags(result.tags),
    imageAlt: cleanText(result.imageAlt, 300),
    content: cleanText(result.content, 60000),
    faqs: cleanFaqs(result.faqs),
    internalLinks: cleanInternalLinks(result.internalLinks, ctx.publishedLinks),
    factsToCheck: cleanFactsToCheck(result.factsToCheck),
    ...(category ? { category } : {}),
    // Part 3B: AI always saves as Draft; never publishes.
    status: "draft",
    factsChecked: false,
  };
}

export async function agentFillSeo(ctx) {
  const result = await chatJson(
    "Fill the SEO fields for this blog (title, slug, meta title, meta description, excerpt, tags, alt text, FAQs). " +
      "Also give 3 title options in 'titleOptions'. Do NOT rewrite the content. Keep every length rule. Never invent facts or links.",
    ctx,
    `{ "title": "...", "titleOptions": ["...","...","..."], "slug": "...", "metaTitle": "...", "metaDescription": "...", "excerpt": "...", "tags": ["..."], "imageAlt": "...", "faqs": [ { "question": "...", "answer": "..." } ] }`,
  );
  const title = cleanText(result.title, BLOG_LIMITS.titleMax + 40);
  return {
    title,
    titleOptions: (Array.isArray(result.titleOptions) ? result.titleOptions : []).map((t) => cleanText(t, 100)).filter(Boolean).slice(0, 3),
    slug: slugify(cleanText(result.slug, 200)) || slugify(title),
    metaTitle: cleanText(result.metaTitle, BLOG_LIMITS.metaTitleMax),
    metaDescription: cleanText(result.metaDescription, BLOG_LIMITS.metaDescriptionMax),
    excerpt: cleanText(result.excerpt, BLOG_LIMITS.excerptMax),
    tags: cleanTags(result.tags),
    imageAlt: cleanText(result.imageAlt, 300),
    faqs: cleanFaqs(result.faqs),
  };
}

const FIELD_SCHEMAS = {
  title: `{ "value": "40-65 chars, includes focus keyword, no clickbait", "options": ["...","...","..."] }`,
  slug: `{ "value": "small letters, numbers, hyphens, 3-6 words, includes keyword" }`,
  metaTitle: `{ "value": "max 60 chars, keyword near start, format: Title | Author" }`,
  metaDescription: `{ "value": "140-160 chars, keyword once, says what reader gets" }`,
  excerpt: `{ "value": "max 200 chars short summary" }`,
  tags: `{ "value": ["3-6 small-letter tags, 1-3 words, reuse old tags"] }`,
  imageAlt: `{ "value": "1 short sentence 5-15 words describing the image" }`,
  content: `{ "value": "markdown, 800-1500 words, H2/H3 structure, keyword in first 2-3 lines + one H2 + conclusion" }`,
  faqs: `{ "value": [ { "question": "...", "answer": "2-4 lines" } ] }`,
  internalLinks: `{ "value": [ { "label": "...", "href": "/blog/..." } ] }`,
  factsToCheck: `{ "value": [ { "text": "...", "checked": false } ] }`,
  category: `{ "value": "one of the fixed list" }`,
};

export async function agentRegenerateField(ctx, field) {
  if (!AI_FILLABLE_FIELDS.includes(field)) {
    fail(400, `Unknown field to regenerate: ${field}`);
  }
  const schema = FIELD_SCHEMAS[field] || `{ "value": "..." }`;
  const result = await chatJson(
    `Regenerate ONLY the field '${field}'. Keep every rule and length for that field. Never invent facts or links. Return { "value": ... }.`,
    ctx,
    schema,
  );
  const raw = result.value ?? result[field];

  switch (field) {
    case "title": {
      const value = cleanText(raw, BLOG_LIMITS.titleMax + 40);
      const options = (Array.isArray(result.options) ? result.options : []).map((t) => cleanText(t, 100)).filter(Boolean).slice(0, 3);
      return { field, value, ...(options.length ? { options } : {}) };
    }
    case "slug":
      return { field, value: slugify(cleanText(raw, 200)) || slugify(ctx.title) };
    case "metaTitle":
      return { field, value: cleanText(raw, BLOG_LIMITS.metaTitleMax) };
    case "metaDescription":
      return { field, value: cleanText(raw, BLOG_LIMITS.metaDescriptionMax) };
    case "excerpt":
      return { field, value: cleanText(raw, BLOG_LIMITS.excerptMax) };
    case "tags":
      return { field, value: cleanTags(raw) };
    case "imageAlt":
      return { field, value: cleanText(raw, 300) };
    case "content":
      return { field, value: cleanText(raw, 60000) };
    case "faqs":
      return { field, value: cleanFaqs(raw) };
    case "internalLinks":
      return { field, value: cleanInternalLinks(raw, ctx.publishedLinks) };
    case "factsToCheck":
      return { field, value: cleanFactsToCheck(raw) };
    case "category": {
      const value = cleanText(raw, 60);
      return { field, value: BLOG_CATEGORIES.includes(value) ? value : ctx.category || BLOG_CATEGORIES[0] };
    }
    default:
      return { field, value: raw };
  }
}

export async function agentCheckMyBlog(ctx) {
  const result = await chatJson(
    "Check My Blog: review this complete blog (possibly written by the human) against every rule in your instructions. " +
      "Do NOT rewrite it. Return honest issues. List EVERY number, name, date, measurement, price and factual claim in 'factsToCheck' so the human can verify; mark checked=false. " +
      "If anything looks like a made-up fact, flag it in 'issues'. Never invent facts yourself.",
    ctx,
    `{
  "issues": [ { "field": "...", "problem": "...", "suggestion": "..." } ],
  "factsToCheck": [ { "text": "...", "checked": false } ],
  "passes": false
}`,
  );
  const issues = (Array.isArray(result.issues) ? result.issues : [])
    .map((item) => ({
      field: cleanText(item?.field, 80),
      problem: cleanText(item?.problem, 500),
      suggestion: cleanText(item?.suggestion, 500),
    }))
    .filter((item) => item.problem)
    .slice(0, 40);
  return {
    issues,
    factsToCheck: cleanFactsToCheck(result.factsToCheck),
    aiPasses: issues.length === 0 && result.passes !== false,
  };
}

export const BLOG_AGENT_FIELDS = AI_FILLABLE_FIELDS;

