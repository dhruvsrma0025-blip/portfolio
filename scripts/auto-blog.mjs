#!/usr/bin/env node
/**
 * Auto Blog Agent for the portfolio (scheduled Mon / Wed / Fri at 10:00 AM
 * IST by `.github/workflows/daily-blog.yml`).
 *
 * What one run does:
 *   1. Finds a fresh topic from Google Custom Search API (niche: AI tools,
 *      technology and student career tips for India). If the Google keys are
 *      not set, it falls back to Google Trends / Google News RSS and then a
 *      small built-in topic list.
 *   2. Asks Groq to write an original Hinglish blog post as strict JSON:
 *      { title, tag, description, slug, content }.
 *   3. Finds a relevant cover image with the Pixabay API and stores a
 *      permanent cdn.pixabay.com link (not the temporary pixabay.com/get link).
 *   4. Adds the post to `src/data/blogs.json` and refreshes `public/sitemap.xml`.
 *   5. Commits and pushes the change so Vercel auto-deploys.
 *
 * Keys are read from `.env` (gitignored) or process env (GitHub Actions):
 *   GROQ_API_KEY, PIXABAY_API_KEY, GOOGLE_API_KEY, GOOGLE_CX
 * Optional: GROQ_MODEL, GROQ_BASE_URL, VITE_SITE_URL
 *
 * Usage:
 *   npm run blog:agent
 *   npm run blog:agent -- --dry-run
 *   npm run blog:agent -- --no-git
 *   npm run blog:agent -- --topic "AI tools for Indian students"
 */

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BLOGS_FILE = path.join(ROOT, "src", "data", "blogs.json");
const SITEMAP_FILE = path.join(ROOT, "public", "sitemap.xml");
const DEFAULT_SITE_URL = "https://portfolio-website-9fa.app.orvisai.com";
const USER_AGENT = "PortfolioAutoBlog/1.0";

const DEVANAGARI = /[\u0900-\u097F]/;

// Load `.env` for local runs. Real environment variables (CI / GitHub Actions)
// already exist, and Node's loadEnvFile does not override them.
if (typeof process.loadEnvFile === "function") {
  try {
    process.loadEnvFile(path.join(ROOT, ".env"));
  } catch {
    // `.env` is optional.
  }
}

let args;
try {
  args = parseArgs(process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

function parseArgs(argv) {
  const out = {
    dryRun: false,
    noGit: false,
    noSitemap: false,
    topic: "",
    model: "",
    help: false,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--dry-run" || arg === "-n") out.dryRun = true;
    else if (arg === "--no-git") out.noGit = true;
    else if (arg === "--no-sitemap") out.noSitemap = true;
    else if (arg === "--help" || arg === "-h") out.help = true;
    else if (arg === "--topic") out.topic = String(argv[++index] || "").trim();
    else if (arg.startsWith("--topic=")) out.topic = arg.slice("--topic=".length).trim();
    else if (arg === "--model") out.model = String(argv[++index] || "").trim();
    else if (arg.startsWith("--model=")) out.model = arg.slice("--model=".length).trim();
    else throw new Error(`Unknown option: ${arg}\nRun with --help to see available options.`);
  }

  return out;
}

function env(name) {
  return String(process.env[name] || "").trim();
}

function firstEnv(...names) {
  for (const name of names) {
    const value = env(name);
    if (value) return value;
  }
  return "";
}

const GROQ_API_KEY = firstEnv("GROQ_API_KEY", "BLOG_AGENT_API_KEY");
const GROQ_MODEL =
  args.model ||
  firstEnv("GROQ_MODEL", "BLOG_AGENT_MODEL") ||
  "openai/gpt-oss-120b";
const GROQ_BASE_URL = (
  firstEnv("GROQ_BASE_URL", "BLOG_AGENT_BASE_URL") ||
  "https://api.groq.com/openai/v1"
).replace(/\/+$/, "");
const PIXABAY_API_KEY = env("PIXABAY_API_KEY");
const GOOGLE_API_KEY = env("GOOGLE_API_KEY");
const GOOGLE_CX = env("GOOGLE_CX");
const SITE_URL = (
  firstEnv("VITE_SITE_URL", "SITE_URL") || DEFAULT_SITE_URL
).replace(/\/+$/, "");

const SECRETS = [GROQ_API_KEY, PIXABAY_API_KEY, GOOGLE_API_KEY].filter(Boolean);

function redact(value) {
  let text = String(value ?? "");
  for (const secret of SECRETS) {
    if (secret) text = text.split(secret).join("[redacted]");
  }
  // Also hide credentials embedded in URLs (for example git remote URLs).
  return text.replace(/https?:\/\/[^\s/@]+@/g, "https://[redacted]@");
}

function log(message) {
  console.log(redact(message));
}

function warn(message) {
  console.warn(redact(message));
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ---------------------------------------------------------------------------
// Small text helpers
// ---------------------------------------------------------------------------

function oneLine(value) {
  return String(value ?? "").replace(/\s+/g, " ").trim();
}

function stripTags(value) {
  return oneLine(String(value ?? "").replace(/<[^>]+>/g, " "));
}

function decodeXml(value) {
  return String(value ?? "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0*39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_match, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_match, code) =>
      String.fromCodePoint(parseInt(code, 16)),
    );
}

function normalizeText(value) {
  return String(value ?? "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function significantWords(value) {
  return normalizeText(value)
    .split(" ")
    .filter((word) => word.length > 2);
}

function isDuplicateTitle(title, existingTitles) {
  const candidate = normalizeText(title);
  if (!candidate) return true;

  const candidateWords = new Set(significantWords(title));

  for (const oldTitle of existingTitles) {
    const old = normalizeText(oldTitle);
    if (!old) continue;
    if (candidate === old) return true;

    const oldWords = new Set(significantWords(oldTitle));
    if (!candidateWords.size || !oldWords.size) continue;

    let common = 0;
    for (const word of candidateWords) {
      if (oldWords.has(word)) common += 1;
    }
    const union = candidateWords.size + oldWords.size - common;
    if (union && common / union >= 0.8) return true;
  }

  return false;
}

function slugify(value) {
  return String(value ?? "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-")
    .slice(0, 70)
    .replace(/-+$/g, "");
}

function uniqueSlug(base, existingPosts) {
  const used = new Set(
    existingPosts
      .map((post) => String(post.slug || "").toLowerCase().trim())
      .filter(Boolean),
  );
  const baseSlug = slugify(base) || `blog-${todayInIndia()}`;
  let candidate = baseSlug;
  let counter = 2;
  while (used.has(candidate)) {
    candidate = `${baseSlug}-${counter}`;
    counter += 1;
  }
  return candidate;
}

function clampText(value, max) {
  const text = String(value ?? "").trim();
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).replace(/\s+\S*$/, "")}…`;
}

function countWords(text) {
  const plain = String(text ?? "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`[^`]*`/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^[#>*\-+\d.\s]+/gm, " ")
    .replace(/[*_~]/g, " ");
  const matches = plain.match(/[\p{L}\p{N}']+/gu);
  return matches ? matches.length : 0;
}

function todayInIndia() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const get = (type) => parts.find((part) => part.type === type)?.value || "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

function indiaDayOfYear() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const get = (type) => Number(parts.find((part) => part.type === type)?.value || 0);
  const start = Date.UTC(get("year"), 0, 1);
  const current = Date.UTC(get("year"), get("month") - 1, get("day"));
  return Math.floor((current - start) / 86400000) + 1;
}

// ---------------------------------------------------------------------------
// blogs.json / sitemap.xml
// ---------------------------------------------------------------------------

function readBlogs() {
  const raw = fs.readFileSync(BLOGS_FILE, "utf8");
  const data = JSON.parse(raw);
  if (!Array.isArray(data)) {
    throw new Error("src/data/blogs.json must contain a JSON array.");
  }
  return data;
}

function writeFileAtomic(file, contents) {
  const temp = `${file}.tmp`;
  fs.writeFileSync(temp, contents, "utf8");
  fs.renameSync(temp, file);
}

function escapeXml(value) {
  return String(value ?? "").replace(
    /[<>&'"]/g,
    (char) =>
      ({
        "<": "&lt;",
        ">": "&gt;",
        "&": "&amp;",
        "'": "&apos;",
        '"': "&quot;",
      })[char],
  );
}

function buildSitemap(posts) {
  const today = todayInIndia();
  const urls = [
    { loc: `${SITE_URL}/`, lastmod: today, changefreq: "weekly", priority: "1.0" },
    { loc: `${SITE_URL}/blog`, lastmod: today, changefreq: "daily", priority: "0.8" },
    ...posts
      .filter((post) => post && post.slug)
      .map((post) => ({
        loc: `${SITE_URL}/blog/${post.slug}`,
        lastmod: post.date || today,
        changefreq: "monthly",
        priority: "0.6",
      })),
  ];

  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ];
  for (const item of urls) {
    lines.push("  <url>");
    lines.push(`    <loc>${escapeXml(item.loc)}</loc>`);
    lines.push(`    <lastmod>${escapeXml(item.lastmod)}</lastmod>`);
    lines.push(`    <changefreq>${item.changefreq}</changefreq>`);
    lines.push(`    <priority>${item.priority}</priority>`);
    lines.push("  </url>");
  }
  lines.push("</urlset>");
  return `${lines.join("\n")}\n`;
}

function updateSitemap(posts) {
  if (!fs.existsSync(SITEMAP_FILE)) return false;
  const next = buildSitemap(posts);
  const current = fs.readFileSync(SITEMAP_FILE, "utf8");
  if (current === next) {
    log("public/sitemap.xml is already up to date.");
    return false;
  }
  writeFileAtomic(SITEMAP_FILE, next);
  log("Updated public/sitemap.xml.");
  return true;
}

// ---------------------------------------------------------------------------
// Topic discovery
// ---------------------------------------------------------------------------

const SEARCH_QUERIES = [
  "AI tools for students India",
  "technology news for students India",
  "student career tips India",
  "AI tools for content creation India",
  "free tech skills courses for students India",
  "digital marketing AI tools India",
  "online earning skills for students India",
  "AI tools for resume and interview preparation India",
];

const NICHE_WORDS = [
  "ai",
  "artificial intelligence",
  "chatgpt",
  "openai",
  "gemini",
  "copilot",
  "claude",
  "technology",
  "tech",
  "gadget",
  "gadgets",
  "app",
  "apps",
  "software",
  "coding",
  "programming",
  "developer",
  "web development",
  "python",
  "data science",
  "cyber",
  "startup",
  "student",
  "students",
  "college",
  "school",
  "education",
  "exam",
  "exams",
  "career",
  "job",
  "jobs",
  "internship",
  "internships",
  "placement",
  "resume",
  "interview",
  "skill",
  "skills",
  "course",
  "courses",
  "learning",
  "digital marketing",
  "smartphone",
  "laptop",
  "freelancing",
  "study",
];

const FALLBACK_TOPICS = [
  "AI tools for Indian students to make study notes faster",
  "Free AI tools for content creation every student should know",
  "How Indian students can build strong tech skills for their career",
  "AI website builder tools for small businesses in India",
  "Digital marketing skills for students in India",
  "Best note-taking and revision apps for students",
  "AI tools for resume and interview preparation in India",
  "Tech career tips for students after 12th in India",
  "How to learn coding with AI tools as a beginner",
  "Freelancing skills for Indian college students",
  "AI tools for digital marketing: a beginner guide",
  "Smart study tips for students using technology",
];

function matchesNiche(text) {
  const lower = String(text ?? "").toLowerCase();
  return NICHE_WORDS.some((word) => {
    if (word.includes(" ")) return lower.includes(word);
    return new RegExp(`\\b${word}\\b`, "i").test(lower);
  });
}

function cleanHeadline(value) {
  let text = oneLine(decodeXml(value));
  // Google News adds " - Publisher" at the end.
  text = text.replace(/\s+-\s+[^-]{2,40}$/, "").trim();
  return text;
}

function extractRssItems(xml) {
  const items = [];
  const itemRegex = /<item\b[^>]*>([\s\S]*?)<\/item>/gi;
  let match;
  while ((match = itemRegex.exec(xml))) {
    const block = match[1];
    const titleMatch = block.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
    const linkMatch = block.match(/<link\b[^>]*>([\s\S]*?)<\/link>/i);
    const descriptionMatch = block.match(
      /<(?:description|content:encoded)\b[^>]*>([\s\S]*?)<\/(?:description|content:encoded)>/i,
    );
    const title = cleanHeadline(titleMatch?.[1] || "");
    if (!title) continue;
    items.push({
      title,
      link: oneLine(decodeXml(linkMatch?.[1] || "")),
      snippet: stripTags(decodeXml(descriptionMatch?.[1] || "")).slice(0, 500),
    });
  }
  return items;
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 30000) {
  return fetch(url, {
    ...options,
    headers: { "User-Agent": USER_AGENT, ...(options.headers || {}) },
    signal: AbortSignal.timeout(timeoutMs),
  });
}

async function googleCustomSearch(query) {
  const url = new URL("https://www.googleapis.com/customsearch/v1");
  url.searchParams.set("key", GOOGLE_API_KEY);
  url.searchParams.set("cx", GOOGLE_CX);
  url.searchParams.set("q", query);
  url.searchParams.set("num", "10");
  url.searchParams.set("safe", "active");
  url.searchParams.set("hl", "en");
  url.searchParams.set("gl", "in");

  const response = await fetchWithTimeout(url, {}, 30000);
  if (!response.ok) {
    throw new Error(`Google Custom Search failed (${response.status})`);
  }
  const data = await response.json();
  return (Array.isArray(data.items) ? data.items : [])
    .map((item) => ({
      title: oneLine(item.title || ""),
      snippet: oneLine(item.snippet || ""),
      link: oneLine(item.link || ""),
      query,
      source: "google-cse",
    }))
    .filter((item) => item.title);
}

async function googleTrends() {
  const url = new URL("https://trends.google.com/trending/rss");
  url.searchParams.set("geo", "IN");
  const response = await fetchWithTimeout(url, {}, 30000);
  if (!response.ok) {
    throw new Error(`Google Trends RSS failed (${response.status})`);
  }
  const xml = await response.text();
  return extractRssItems(xml).map((item) => ({
    ...item,
    source: "google-trends",
    query: "trending India",
  }));
}

async function googleNewsSearch(query) {
  const url = new URL("https://news.google.com/rss/search");
  url.searchParams.set("q", query);
  url.searchParams.set("hl", "en-IN");
  url.searchParams.set("gl", "IN");
  url.searchParams.set("ceid", "IN:en");

  const response = await fetchWithTimeout(url, {}, 30000);
  if (!response.ok) {
    throw new Error(`Google News RSS failed (${response.status})`);
  }
  const xml = await response.text();
  return extractRssItems(xml).map((item) => ({
    ...item,
    source: "google-news",
    query,
  }));
}

function pickCandidate(items) {
  const shortlist = items.slice(0, 5);
  return shortlist[Math.floor(Math.random() * shortlist.length)];
}

async function discoverTopic(existingTitles) {
  if (args.topic) {
    return {
      topic: args.topic,
      sourceTitle: args.topic,
      snippet: "",
      link: "",
      query: "manual",
      source: "manual",
    };
  }

  const offset = indiaDayOfYear() % SEARCH_QUERIES.length;
  const rotatedQueries = [
    ...SEARCH_QUERIES.slice(offset),
    ...SEARCH_QUERIES.slice(0, offset),
  ];

  if (GOOGLE_API_KEY && GOOGLE_CX) {
    for (const query of rotatedQueries) {
      try {
        const items = await googleCustomSearch(query);
        const fresh = items.filter(
          (item) =>
            matchesNiche(`${item.title} ${item.snippet}`) &&
            !isDuplicateTitle(item.title, existingTitles),
        );
        if (fresh.length) {
          const chosen = pickCandidate(fresh);
          return {
            topic: cleanHeadline(chosen.title),
            sourceTitle: chosen.title,
            snippet: chosen.snippet,
            link: chosen.link,
            query,
            source: chosen.source,
          };
        }
      } catch (error) {
        warn(`Google Custom Search failed for "${query}": ${error.message}`);
      }
    }
    warn("Google Custom Search returned no fresh topic. Trying RSS fallback.");
  } else {
    warn(
      "GOOGLE_API_KEY / GOOGLE_CX not set. Using Google Trends + Google News RSS fallback.",
    );
  }

  try {
    const trends = await googleTrends();
    const fresh = trends.filter(
      (item) =>
        matchesNiche(item.title) && !isDuplicateTitle(item.title, existingTitles),
    );
    if (fresh.length) {
      const chosen = pickCandidate(fresh);
      return {
        topic: cleanHeadline(chosen.title),
        sourceTitle: chosen.title,
        snippet: chosen.snippet,
        link: chosen.link,
        query: chosen.query,
        source: chosen.source,
      };
    }
  } catch (error) {
    warn(`Google Trends RSS failed: ${error.message}`);
  }

  for (const query of rotatedQueries.slice(0, 3)) {
    try {
      const items = await googleNewsSearch(query);
      const fresh = items.filter(
        (item) =>
          matchesNiche(`${item.title} ${item.snippet}`) &&
          !isDuplicateTitle(item.title, existingTitles),
      );
      if (fresh.length) {
        const chosen = pickCandidate(fresh);
        return {
          topic: cleanHeadline(chosen.title),
          sourceTitle: chosen.title,
          snippet: chosen.snippet,
          link: chosen.link,
          query,
          source: chosen.source,
        };
      }
    } catch (error) {
      warn(`Google News RSS failed for "${query}": ${error.message}`);
    }
  }

  const fallback = FALLBACK_TOPICS.find(
    (topic) => !isDuplicateTitle(topic, existingTitles),
  );
  if (fallback) {
    return {
      topic: fallback,
      sourceTitle: fallback,
      snippet: "",
      link: "",
      query: "fallback",
      source: "fallback",
    };
  }

  throw new Error(
    "Could not find a fresh topic. Google/RSS sources and fallback ideas were empty or already used.",
  );
}

// ---------------------------------------------------------------------------
// Groq blog writing
// ---------------------------------------------------------------------------

const SYSTEM_PROMPT = `You are a careful Hinglish blog writer for Dhruv Sharma's portfolio (digital marketer and AI web builder from India). Your readers are Indian students and young professionals. Write natural Roman-script Hinglish: Hindi sentences written in English letters, mixed with common English tech words, the way young Indians write online. Never use Devanagari script. Write original, practical, honest content. Never invent personal experiences, fake statistics, prices, dates, studies, quotes or guarantees. Do not copy the source article. Return ONLY valid JSON.`;

const TAG_ALIASES = {
  ai: "AI Tools",
  "ai tools": "AI Tools",
  "ai tool": "AI Tools",
  technology: "Technology",
  tech: "Technology",
  "student career": "Student Career",
  career: "Student Career",
  "digital marketing": "Digital Marketing",
  "web development": "Web Development",
  "study tips": "Study Tips",
  study: "Study Tips",
  freelancing: "Freelancing",
};

function buildUserPrompt(topic, existingTitles) {
  const avoid = existingTitles.length
    ? existingTitles
        .slice(0, 100)
        .map((title) => `- ${title}`)
        .join("\n")
    : "- (none)";

  return `Write one complete blog post in Hinglish.

Today's date: ${todayInIndia()}
Niche: AI tools, technology and student career tips for India.
Topic to write about: ${topic.topic}
Source headline (context only, do not copy): ${topic.sourceTitle || topic.topic}
Source snippet (context only, do not copy): ${topic.snippet || "(none)"}

Do not repeat or closely paraphrase these existing blog titles:
${avoid}

Return ONLY one valid JSON object with exactly these keys:
{
  "title": "clear, specific Hinglish title, 40-90 characters, no clickbait",
  "tag": "one short category such as AI Tools, Technology, Student Career, Digital Marketing, Web Development, Study Tips or Freelancing",
  "description": "exactly two short lines separated by \\n; max 220 characters total",
  "slug": "3-6 lowercase kebab-case words, unique, based on the title",
  "content": "complete blog post in Markdown"
}

Content rules:
- Write in Roman-script Hinglish only. Never use Devanagari letters.
- Target 750-1100 words. Start with a short intro of 2-3 lines.
- Use 4-6 "## " H2 headings. Short paragraphs of 2-4 lines. Use bullet lists where helpful.
- Do not include a top-level "# " H1 title.
- Include one short FAQ section with the heading "## FAQs" and 2-3 questions (use "### " for each question).
- Give practical tips useful for Indian students. Keep all facts general and safe.
- Do not invent news, personal stories, numbers, prices, studies or promises.
- If the topic comes from a news headline, treat it only as context: do not add
  specific dates, deadlines, eligibility rules, team sizes, prizes, fees or
  statistics that are not present in the source snippet. Write general,
  evergreen guidance around the theme instead.
- If you mention a tool, keep the description general; do not claim specific prices, limits or features you are not sure about.
- No HTML tags, no images and no markdown tables.
- End with a short conclusion and a friendly takeaway.`;
}

function extractJson(text) {
  let cleaned = String(text ?? "").trim();
  cleaned = cleaned
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    // Fall through to locating the first JSON object.
  }

  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start !== -1 && end > start) {
    return JSON.parse(cleaned.slice(start, end + 1));
  }
  throw new Error("AI response did not contain a JSON object.");
}

function normalizeDescription(value) {
  let text = String(value ?? "")
    .replace(/\\n/g, "\n")
    .replace(/\r\n/g, "\n")
    .trim();
  const lines = text
    .split("\n")
    .map((line) => oneLine(line))
    .filter(Boolean);

  if (lines.length >= 2) {
    return clampText(`${lines[0]}\n${lines.slice(1).join(" ")}`, 240);
  }

  const sentences =
    text.match(/[^.!?]+[.!?]+/g)?.map((sentence) => oneLine(sentence)).filter(Boolean) ||
    [];
  if (sentences.length >= 2) {
    return clampText(
      `${sentences[0]}\n${sentences.slice(1).join(" ")}`,
      240,
    );
  }

  if (lines.length === 1 && lines[0].length > 30) {
    const words = lines[0].split(" ");
    const middle = Math.ceil(words.length / 2);
    return clampText(
      `${words.slice(0, middle).join(" ")}\n${words.slice(middle).join(" ")}`,
      240,
    );
  }

  return lines[0] || "";
}

function looksLikeHtml(value) {
  return /<\/?(?:p|h[1-6]|ul|ol|li|strong|em|a|br|blockquote|div|section|article)\b/i.test(
    value,
  );
}

function htmlToMarkdown(html) {
  return String(html ?? "")
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi, "\n\n# $1\n\n")
    .replace(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gi, "\n\n## $1\n\n")
    .replace(/<h3\b[^>]*>([\s\S]*?)<\/h3>/gi, "\n\n### $1\n\n")
    .replace(/<h4\b[^>]*>([\s\S]*?)<\/h4>/gi, "\n\n#### $1\n\n")
    .replace(/<h5\b[^>]*>([\s\S]*?)<\/h5>/gi, "\n\n##### $1\n\n")
    .replace(/<h6\b[^>]*>([\s\S]*?)<\/h6>/gi, "\n\n###### $1\n\n")
    .replace(/<strong\b[^>]*>([\s\S]*?)<\/strong>/gi, "**$1**")
    .replace(/<b\b[^>]*>([\s\S]*?)<\/b>/gi, "**$1**")
    .replace(/<em\b[^>]*>([\s\S]*?)<\/em>/gi, "*$1*")
    .replace(/<i\b[^>]*>([\s\S]*?)<\/i>/gi, "*$1*")
    .replace(
      /<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi,
      "[$2]($1)",
    )
    .replace(/<li\b[^>]*>([\s\S]*?)<\/li>/gi, "- $1\n")
    .replace(/<blockquote\b[^>]*>([\s\S]*?)<\/blockquote>/gi, "\n> $1\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(?:p|div|section|article)>/gi, "\n\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0*39;|&apos;/g, "'")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function cleanMarkdownContent(value) {
  let content = String(value ?? "")
    .replace(/\r\n/g, "\n")
    .trim();
  content = content
    .replace(/^```(?:markdown|md)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  if (looksLikeHtml(content)) content = htmlToMarkdown(content);

  // Remove a leading H1 (the page already renders the post title as H1).
  content = content.replace(/^#\s+[^\n]*\n+/, "");
  return content.replace(/\n{3,}/g, "\n\n").trim();
}

function normalizeTag(value) {
  const raw = oneLine(value).replace(/^#/, "");
  const key = normalizeText(raw);
  return (TAG_ALIASES[key] || raw || "Technology").slice(0, 40);
}

function validateGenerated(data, existingTitles) {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return { post: null, issues: ["response is not a JSON object"] };
  }

  const issues = [];
  const title = oneLine(data.title);
  const tag = normalizeTag(data.tag);
  const description = normalizeDescription(data.description);
  const slug = slugify(data.slug || title);
  const content = cleanMarkdownContent(data.content);

  if (!title) issues.push("title is missing");
  else if (title.length < 25 || title.length > 110) {
    issues.push("title should be 25-110 characters");
  } else if (isDuplicateTitle(title, existingTitles)) {
    issues.push("title is too similar to an existing blog title");
  }

  if (!tag) issues.push("tag is missing");
  else if (tag.length > 40) issues.push("tag is too long");

  if (!description) {
    issues.push("description is missing");
  } else {
    const lines = description.split("\n").filter(Boolean);
    if (lines.length !== 2) {
      issues.push("description must have exactly two short lines");
    }
    if (description.length > 260) {
      issues.push("description is too long (max 260 characters)");
    }
  }

  if (!slug) issues.push("slug is missing");
  else if (slug.split("-").length < 2) {
    issues.push("slug should have at least two words");
  }

  if (!content) {
    issues.push("content is missing");
  } else {
    const words = countWords(content);
    if (words < 600) {
      issues.push(`content is too short (${words} words; need 750-1100)`);
    }
    if (words > 1300) {
      issues.push(`content is too long (${words} words; need 750-1100)`);
    }

    const h2Count = (content.match(/^##\s+\S/gm) || []).length;
    if (h2Count < 4) {
      issues.push(`content needs 4-6 H2 headings (found ${h2Count})`);
    }
    if (h2Count > 7) {
      issues.push(`too many H2 headings (found ${h2Count})`);
    }
    if (/^#\s+\S/m.test(content)) {
      issues.push("content must not include an H1 heading");
    }
    if (/<[a-z][^>]*>/i.test(content)) {
      issues.push("content must be Markdown, not HTML");
    }
  }

  const checks = [title, tag, description, content];
  if (checks.some((value) => DEVANAGARI.test(String(value ?? "")))) {
    issues.push("write in Roman-script Hinglish only; no Devanagari characters");
  }

  if (issues.length) return { post: null, issues };

  return {
    post: {
      title,
      tag,
      description,
      slug,
      content,
    },
    issues: [],
  };
}

async function postGroq(messages, { temperature = 0.75, maxTokens = 5000 } = {}) {
  const body = {
    model: GROQ_MODEL,
    messages,
    temperature,
    max_tokens: maxTokens,
  };
  // GPT-OSS models spend output tokens on hidden reasoning; keep it low so the
  // JSON post itself fits inside max_tokens.
  if (GROQ_MODEL.startsWith("openai/gpt-oss")) {
    body.reasoning_effort = "low";
  }

  const url = `${GROQ_BASE_URL}/chat/completions`;
  let lastError = null;

  for (let attempt = 1; attempt <= 3; attempt += 1) {
    let waitMs = 2000 * 2 ** (attempt - 1);

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${GROQ_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(120000),
      });

      if (response.status === 401) {
        throw new Error(
          "Groq rejected the API key (401). Check GROQ_API_KEY in .env.",
        );
      }

      if (response.status === 429 || response.status >= 500) {
        const text = await response.text().catch(() => "");
        lastError = new Error(
          `Groq temporary error ${response.status}: ${text.slice(0, 200)}`,
        );
        const match = text.match(/try again in ([0-9.]+)\s*s/i);
        if (match) waitMs = Math.min(Number(match[1]) + 1, 90) * 1000;
      } else if (!response.ok) {
        const text = await response.text().catch(() => "");
        throw new Error(`Groq API error ${response.status}: ${text.slice(0, 300)}`);
      } else {
        const data = await response.json();
        const content = data?.choices?.[0]?.message?.content;
        if (typeof content === "string" && content.trim()) return content;
        lastError = new Error("Groq returned an empty response.");
      }
    } catch (error) {
      // Configuration / key errors should fail immediately.
      if (
        /Groq rejected the API key|Groq API error/.test(String(error?.message))
      ) {
        throw error;
      }
      lastError = error;
    }

    if (attempt < 3) {
      warn(
        `Groq request failed (${lastError?.message || "unknown error"}). Retrying in ${Math.round(waitMs / 1000)}s...`,
      );
      await sleep(waitMs);
    }
  }

  throw new Error(
    `Groq request failed after 3 attempts: ${lastError?.message || "unknown error"}`,
  );
}

async function generateBlogPost(topic, existingTitles) {
  const messages = [
    { role: "system", content: SYSTEM_PROMPT },
    { role: "user", content: buildUserPrompt(topic, existingTitles) },
  ];

  let lastIssues = [];

  for (let attempt = 1; attempt <= 3; attempt += 1) {
    log(`Writing blog with Groq model "${GROQ_MODEL}" (attempt ${attempt}/3)...`);
    const raw = await postGroq(messages);

    let data;
    try {
      data = extractJson(raw);
    } catch (error) {
      data = undefined;
      lastIssues = [error.message];
    }

    if (data !== undefined) {
      const result = validateGenerated(data, existingTitles);
      lastIssues = result.issues;
      if (result.post) {
        log(`Blog generated: "${result.post.title}" (${countWords(result.post.content)} words).`);
        return result.post;
      }
    }

    warn(`AI output needs fixes: ${lastIssues.join("; ")}`);
    if (attempt < 3) {
      messages.push({ role: "assistant", content: raw });
      messages.push({
        role: "user",
        content: `Your last answer was not acceptable because: ${lastIssues.join("; ")}. Fix every issue and return ONLY the corrected JSON object with no markdown fences. Use Roman-script Hinglish only (no Devanagari), 750-1100 words, 4-6 "## " H2 headings, and exactly two lines in description separated by \\n.`,
      });
    }
  }

  throw new Error(
    `Could not generate a valid blog after 3 attempts. Last issues: ${lastIssues.join("; ")}`,
  );
}

// ---------------------------------------------------------------------------
// Pixabay cover image (permanent cdn.pixabay.com URLs)
// ---------------------------------------------------------------------------

const PIXABAY_SIZES = ["_1280", "_960_720", "_640"];

async function isImageUrl(url) {
  try {
    const response = await fetch(url, {
      headers: { "User-Agent": USER_AGENT, Range: "bytes=0-63" },
      signal: AbortSignal.timeout(15000),
    });
    const type = (response.headers.get("content-type") || "").toLowerCase();
    const ok = (response.status === 200 || response.status === 206) && type.startsWith("image/");
    try {
      await response.body?.cancel();
    } catch {
      // Ignore body-cancel errors.
    }
    return ok;
  } catch {
    return false;
  }
}

function pixabayCdnCandidates(hit) {
  const preview = String(hit.previewURL || "").trim();
  if (!preview.startsWith("https://cdn.pixabay.com/")) return [];

  // previewURL looks like:
  // https://cdn.pixabay.com/photo/2020/01/01/12/34/name-123456_150.jpg
  // Swap the size suffix to get a permanent larger image.
  const match = preview.match(/_[0-9]+(\.[A-Za-z0-9]+)$/);
  if (!match) return [preview];

  const base = preview.slice(0, match.index);
  const extension = match[1];
  return [
    ...PIXABAY_SIZES.map((size) => `${base}${size}${extension}`),
    preview,
  ];
}

// Normalize an image URL to a stable identity so two sizes of the same
// Pixabay photo (for example `_1280.jpg` and `_640.jpg`) count as the same
// cover. Local images keep their path.
function imageKey(url) {
  const value = String(url ?? "").trim();
  if (!value) return "";
  try {
    const parsed = new URL(value, "https://local.invalid");
    let pathname = parsed.pathname.toLowerCase();
    if (parsed.hostname.toLowerCase() === "cdn.pixabay.com") {
      pathname = pathname.replace(/_[0-9]+(\.[a-z0-9]+)$/, "$1");
    }
    return `${parsed.hostname.toLowerCase()}${pathname}`;
  } catch {
    return value.toLowerCase();
  }
}

const IMAGE_STOP_WORDS = new Set([
  "best",
  "top",
  "free",
  "for",
  "the",
  "and",
  "with",
  "to",
  "in",
  "of",
  "a",
  "an",
  "on",
  "how",
  "why",
  "what",
  "guide",
  "tips",
  "2025",
  "2026",
  "2027",
  "india",
  "indian",
  "ka",
  "ki",
  "ke",
  "se",
  "mein",
  "aur",
  "ko",
  "ek",
  "kya",
  "kaise",
  "naya",
  "nayi",
]);

// Visual themes make Pixabay search reliable even when the topic is a news
// headline (for example "Vice-President urges IIT Madras students..." should
// return a campus/students photo, not a random politician portrait).
const IMAGE_THEMES = [
  {
    keywords:
      /\b(students?|study|studying|exam|exams|college|campus|school|university|iit|neet|jee|learning|revision|notes?)\b/i,
    query: "students studying",
  },
  {
    keywords:
      /\b(ai|artificial intelligence|chatgpt|openai|gemini|machine learning|ml|prompt|prompts)\b/i,
    query: "artificial intelligence technology",
  },
  {
    keywords:
      /\b(coding|code|programming|python|developer|software|web development|app development)\b/i,
    query: "programming code laptop",
  },
  {
    keywords:
      /\b(marketing|seo|social media|content creation|branding|digital marketing)\b/i,
    query: "digital marketing",
  },
  {
    keywords: /\b(design|canva|figma|graphic|ui|ux)\b/i,
    query: "graphic design workspace",
  },
  {
    keywords:
      /\b(resume|cv|interview|internship|placement|job|career|hiring|recruit|recruiter)\b/i,
    query: "job interview professional",
  },
  {
    keywords:
      /\b(earning|money|freelance|income|salary|finance|business|startup)\b/i,
    query: "laptop workspace business",
  },
  {
    keywords: /\b(technology|tech|innovation|robot|future|digital|gadget)\b/i,
    query: "technology innovation",
  },
];

function buildImageQuery(topic) {
  const words = String(topic ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 2 && !IMAGE_STOP_WORDS.has(word));
  const unique = [...new Set(words)].slice(0, 5);
  return (unique.join(" ") || "technology students").slice(0, 100);
}

function buildImageQueries(topic, tag = "") {
  const text = `${tag} ${topic}`;
  const queries = [];
  for (const theme of IMAGE_THEMES) {
    if (theme.keywords.test(text)) queries.push(theme.query);
  }
  queries.push(buildImageQuery(topic));
  queries.push("students technology");
  return [...new Set(queries.filter(Boolean))].slice(0, 4);
}

async function searchPixabayImage(query, topic, usedKeys = new Set()) {
  try {
    const url = new URL("https://pixabay.com/api/");
    url.searchParams.set("key", PIXABAY_API_KEY);
    url.searchParams.set("q", query);
    url.searchParams.set("image_type", "photo");
    url.searchParams.set("orientation", "horizontal");
    url.searchParams.set("safesearch", "true");
    url.searchParams.set("per_page", "20");
    url.searchParams.set("page", "1");

    const response = await fetchWithTimeout(url, {}, 30000);
    if (!response.ok) {
      throw new Error(`Pixabay API failed (${response.status})`);
    }
    const data = await response.json();
    const hits = Array.isArray(data.hits) ? data.hits : [];

    for (const hit of hits) {
      const candidates = pixabayCdnCandidates(hit);
      if (!candidates.length) continue;
      // Every size of one Pixabay photo shares the same key, so skip any hit
      // whose photo is already used as a cover on another card.
      if (usedKeys.has(imageKey(candidates[0]))) continue;
      for (const candidate of candidates) {
        if (await isImageUrl(candidate)) {
          return {
            url: candidate,
            alt:
              clampText(hit.tags, 140) ||
              clampText(`Cover image for ${topic}`, 140),
          };
        }
      }
    }
  } catch (error) {
    warn(`Pixabay image search failed for "${query}": ${error.message}`);
  }
  return null;
}

async function findCoverImage(topic, tag = "", existingImages = []) {
  const usedKeys = new Set(
    existingImages.map((url) => imageKey(url)).filter(Boolean),
  );

  if (!PIXABAY_API_KEY) {
    warn("PIXABAY_API_KEY is missing; using the placeholder cover image.");
    return {
      url: "/img/blog-placeholder.svg",
      alt: clampText(`Cover image for ${topic}`, 140),
    };
  }

  for (const query of buildImageQueries(topic, tag)) {
    const image = await searchPixabayImage(query, topic, usedKeys);
    if (image) return image;
  }

  warn("No unused Pixabay image found; using the placeholder cover image.");
  return {
    url: "/img/blog-placeholder.svg",
    alt: clampText(`Cover image for ${topic}`, 140),
  };
}

// ---------------------------------------------------------------------------
// Git commit + push
// ---------------------------------------------------------------------------

function git(gitArgs, { allowFail = false } = {}) {
  try {
    return execFileSync("git", gitArgs, {
      cwd: ROOT,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    }).trim();
  } catch (error) {
    if (allowFail) return "";
    const stderr = error?.stderr ? String(error.stderr).trim() : error.message;
    throw new Error(`git ${gitArgs[0]} failed: ${redact(stderr)}`);
  }
}

function commitAndPush(post) {
  if (args.noGit) {
    log("Skipping git commit/push (--no-git).");
    return;
  }

  if (!fs.existsSync(path.join(ROOT, ".git"))) {
    warn(
      "No .git folder found — skipping commit/push. Run this from the connected GitHub repo (or GitHub Actions) to deploy.",
    );
    return;
  }

  if (!git(["config", "user.name"], { allowFail: true })) {
    git(["config", "user.name", "github-actions[bot]"]);
  }
  if (!git(["config", "user.email"], { allowFail: true })) {
    git(["config", "user.email", "41898282+github-actions[bot]@users.noreply.github.com"]);
  }

  git(["add", "src/data/blogs.json", "public/sitemap.xml"]);
  const staged = git(["diff", "--cached", "--name-only"], { allowFail: true });
  if (!staged.trim()) {
    log("No file changes to commit.");
    return;
  }

  git(["commit", "-m", `blog: auto publish "${post.title}"`]);
  log("Created git commit.");

  const remotes = git(["remote"], { allowFail: true });
  if (!remotes.trim()) {
    warn("No git remote configured — commit created locally, push skipped.");
    return;
  }

  const branch = git(["rev-parse", "--abbrev-ref", "HEAD"], { allowFail: true });
  if (!branch || branch === "HEAD") {
    throw new Error("Not on a git branch; cannot push.");
  }

  try {
    git(["push", "origin", branch]);
  } catch (error) {
    warn("Push failed; trying pull --rebase and push again...");
    git(["pull", "--rebase", "--autostash", "origin", branch]);
    git(["push", "origin", branch]);
  }

  log(`Pushed to origin/${branch}. Vercel will auto-deploy the new blog.`);
}

// ---------------------------------------------------------------------------
// Help + main
// ---------------------------------------------------------------------------

function printHelp() {
  console.log(`Auto Blog Agent (runs Mon / Wed / Fri at 10:00 AM IST on GitHub Actions)

Usage:
  npm run blog:agent
  npm run blog:agent -- --dry-run
  npm run blog:agent -- --no-git
  npm run blog:agent -- --topic "AI tools for Indian students"
  npm run blog:agent -- --model openai/gpt-oss-120b

Options:
  --dry-run, -n      Generate and print the post. Do not write files or commit.
  --no-git           Write blogs.json and sitemap.xml, but do not commit/push.
  --no-sitemap       Do not update public/sitemap.xml.
  --topic <text>     Skip topic discovery and use this topic.
  --model <name>     Override GROQ_MODEL for this run.
  --help, -h         Show this help.

Environment (.env or process env):
  GROQ_API_KEY       Groq API key (falls back to BLOG_AGENT_API_KEY)
  GROQ_MODEL         Groq model (default openai/gpt-oss-120b)
  PIXABAY_API_KEY    Pixabay API key for the cover image
  GOOGLE_API_KEY     Google Custom Search API key
  GOOGLE_CX          Google Programmable Search Engine ID
  VITE_SITE_URL      Public site URL used in sitemap.xml

If Google keys are missing, the agent uses Google Trends / Google News RSS
as a topic fallback. Without a .git repo, it writes the files and skips push.`);
}

async function main() {
  if (args.help) {
    printHelp();
    return;
  }

  log("Auto Blog Agent starting...");
  if (!GROQ_API_KEY) {
    throw new Error(
      "GROQ_API_KEY is missing. Add it to .env or set it in GitHub Actions secrets.",
    );
  }

  const existingPosts = readBlogs();
  const existingTitles = existingPosts
    .map((post) => post.title)
    .filter((title) => typeof title === "string" && title.trim());

  log(`Loaded ${existingPosts.length} existing posts from src/data/blogs.json.`);

  const topic = await discoverTopic(existingTitles);
  log(`Selected topic: ${topic.topic} (source: ${topic.source})`);

  const generated = await generateBlogPost(topic, existingTitles);

  const cover = await findCoverImage(
    topic.topic,
    generated.tag,
    existingPosts.map((post) => post.image),
  );
  log(`Cover image: ${cover.url}`);

  const post = {
    title: generated.title,
    tag: generated.tag,
    description: generated.description,
    image: cover.url,
    imageAlt: cover.alt,
    date: todayInIndia(),
    slug: uniqueSlug(generated.slug, existingPosts),
    content: generated.content,
  };

  if (args.dryRun) {
    log("Dry run complete. No files were changed.");
    console.log(JSON.stringify(post, null, 2));
    return;
  }

  const nextPosts = [post, ...existingPosts];
  writeFileAtomic(BLOGS_FILE, `${JSON.stringify(nextPosts, null, 2)}\n`);
  log(`Saved new post to src/data/blogs.json (slug: ${post.slug}).`);

  if (!args.noSitemap) updateSitemap(nextPosts);
  commitAndPush(post);
  log("Done.");
}

main().catch((error) => {
  console.error(redact(error?.stack || error?.message || error));
  process.exitCode = 1;
});
