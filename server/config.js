import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const serverDir = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(serverDir, "..");

// Load the existing Vite .env file for server-side values too. Existing
// environment variables always win, so production platforms can override them.
try {
  process.loadEnvFile(path.join(ROOT, ".env"));
} catch {
  // .env is optional.
}

export const PORT = Number(process.env.PORT || 3001);
export const DB_PATH = process.env.DB_PATH
  ? path.resolve(ROOT, process.env.DB_PATH)
  : path.join(serverDir, "data", "portfolio.db");
export const UPLOADS_DIR = process.env.UPLOADS_DIR
  ? path.resolve(ROOT, process.env.UPLOADS_DIR)
  : path.join(serverDir, "uploads");
export const SESSION_COOKIE = "dhruv_portfolio_session";
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export const ADMIN_EMAIL = (
  process.env.ADMIN_EMAIL || "dhruvmoudgil11@gmail.com"
)
  .trim()
  .toLowerCase();
export const ADMIN_PASSWORD =
  process.env.ADMIN_PASSWORD || "change-this-strong-password";
export const ADMIN_NAME = (process.env.ADMIN_NAME || "Dhruv Sharma").trim();

// Contact-form email delivery (Brevo). These are server-only values: never add
// a VITE_ prefix, because Vite inlines VITE_* variables into the browser bundle.
export const BREVO_API_KEY = (process.env.BREVO_API_KEY || "").trim();
export const BREVO_SENDER_EMAIL = (
  process.env.BREVO_SENDER_EMAIL || "dhruvsrma0025@gmail.com"
).trim();
export const BREVO_SENDER_NAME = (
  process.env.BREVO_SENDER_NAME || "Dhruv Sharma Portfolio"
).trim();
export const CONTACT_NOTIFICATION_EMAIL = (
  process.env.CONTACT_NOTIFICATION_EMAIL || ADMIN_EMAIL
).trim();

export const CLIENT_ORIGINS = (
  process.env.CLIENT_ORIGIN ||
  "http://localhost:5173,http://127.0.0.1:5173"
)
  .split(",")
  .map((origin) => origin.trim().replace(/\/+$/, ""))
  .filter(Boolean);

export const IS_PRODUCTION = process.env.NODE_ENV === "production";

// Vercel and Render are different sites, so a cross-site admin session cookie
// needs SameSite=None (plus Secure). Local development stays on Lax.
export const COOKIE_SAME_SITE = (
  process.env.COOKIE_SAME_SITE || (IS_PRODUCTION ? "none" : "lax")
)
  .trim()
  .toLowerCase();
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

// Supabase (Postgres) backend. When SUPABASE_URL + SUPABASE_SERVICE_KEY (or
// SUPABASE_ANON_KEY) are set, the admin API stores/reads all content in
// Supabase. Otherwise it falls back to the local SQLite database.
export const SUPABASE_URL = (process.env.SUPABASE_URL || "").trim().replace(
  /\/+$/,
  "",
);
export const SUPABASE_SERVICE_KEY = (
  process.env.SUPABASE_SERVICE_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  ""
).trim();
export const isSupabaseEnabled = Boolean(SUPABASE_URL && SUPABASE_SERVICE_KEY);

// Pixabay image search (server-only; free images, only the image link is
// stored, never image data). Never prefix with VITE_.
export const PIXABAY_API_KEY = (process.env.PIXABAY_API_KEY || "").trim();

// Optional default blog id for Blog Agent targeting. Server-only; not a secret
// (blog ids are already used in public /blog/:slug URLs) but kept off VITE_.
export const BLOG_ID = (process.env.BLOG_ID || "").trim();

export function ensureRuntimeDirs() {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

export const ALLOWED_THEMES = [
  "crimson",
  "gold",
  "forest",
  "ocean",
  "plum",
  "mono",
];

export const THEME_LABELS = {
  crimson: "Crimson Paper",
  gold: "Ink & Gold",
  forest: "Forest Ink",
  ocean: "Ocean Press",
  plum: "Plum Studio",
  mono: "Mono Print",
};
