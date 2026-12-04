import fs from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { seedPortfolio } from "../src/data/seed.js";
import {
  ADMIN_EMAIL,
  ADMIN_NAME,
  ADMIN_PASSWORD,
  ALLOWED_THEMES,
  DB_PATH,
  ensureRuntimeDirs,
} from "./config.js";
import { hashPassword } from "./password.js";
import { getSupabase } from "./supabase.js";

ensureRuntimeDirs();

const isNewDatabase = !fs.existsSync(DB_PATH);
export const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  PRAGMA busy_timeout = 5000;

  CREATE TABLE IF NOT EXISTS meta (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS admin_users (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    avatar_url TEXT,
    password_changed_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS profile (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    name TEXT NOT NULL,
    role TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL DEFAULT '',
    site_url TEXT NOT NULL DEFAULT '',
    intro TEXT NOT NULL DEFAULT '',
    about_heading TEXT NOT NULL DEFAULT 'about me',
    about_text TEXT NOT NULL DEFAULT '',
    about_tags TEXT NOT NULL DEFAULT '[]',
    hero_image TEXT NOT NULL DEFAULT '',
    about_image TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS social_links (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    platform TEXT NOT NULL,
    label TEXT NOT NULL,
    url TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS skills (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    level INTEGER NOT NULL DEFAULT 50 CHECK (level BETWEEN 0 AND 100),
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS education (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    institution TEXT NOT NULL,
    degree TEXT NOT NULL,
    start_year TEXT NOT NULL DEFAULT '',
    end_year TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'Completed',
    description TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    image TEXT NOT NULL DEFAULT '',
    tag TEXT NOT NULL DEFAULT '',
    technologies TEXT NOT NULL DEFAULT '[]',
    github_url TEXT NOT NULL DEFAULT '',
    live_url TEXT NOT NULL DEFAULT '',
    featured INTEGER NOT NULL DEFAULT 0,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    subject TEXT NOT NULL DEFAULT '',
    message TEXT NOT NULL,
    is_read INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    admin_id INTEGER NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL,
    user_agent TEXT NOT NULL DEFAULT ''
  );

  CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);
  CREATE INDEX IF NOT EXISTS idx_messages_created ON messages(created_at);
  CREATE INDEX IF NOT EXISTS idx_messages_read ON messages(is_read);
  CREATE TABLE IF NOT EXISTS blogs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    meta_title TEXT NOT NULL DEFAULT '',
    meta_description TEXT NOT NULL DEFAULT '',
    excerpt TEXT NOT NULL DEFAULT '',
    content TEXT NOT NULL DEFAULT '',
    cover_image TEXT NOT NULL DEFAULT '',
    image_alt TEXT NOT NULL DEFAULT '',
    category TEXT NOT NULL DEFAULT '',
    tags TEXT NOT NULL DEFAULT '[]',
    focus_keyword TEXT NOT NULL DEFAULT '',
    experience_notes TEXT NOT NULL DEFAULT '[]',
    target_reader TEXT NOT NULL DEFAULT '',
    language TEXT NOT NULL DEFAULT 'English',
    faqs TEXT NOT NULL DEFAULT '[]',
    internal_links TEXT NOT NULL DEFAULT '[]',
    facts_to_check TEXT NOT NULL DEFAULT '[]',
    status TEXT NOT NULL DEFAULT 'draft',
    scheduled_at TEXT NOT NULL DEFAULT '',
    facts_checked INTEGER NOT NULL DEFAULT 0,
    noindex INTEGER NOT NULL DEFAULT 0,
    author_name TEXT NOT NULL DEFAULT '',
    published_at TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_skills_order ON skills(sort_order);
  CREATE INDEX IF NOT EXISTS idx_projects_order ON projects(sort_order);
  CREATE INDEX IF NOT EXISTS idx_blogs_status ON blogs(status);
  CREATE INDEX IF NOT EXISTS idx_blogs_published ON blogs(published_at);
`);

const nowIso = () => new Date().toISOString();
const parseJson = (value, fallback = []) => {
  try {
    const parsed = JSON.parse(value);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
};

// ---------------------------------------------------------------------------
// Local SQLite helpers (used when Supabase is not configured).
// ---------------------------------------------------------------------------

function seedAdmin() {
  const existing = db
    .prepare("SELECT id FROM admin_users WHERE id = 1")
    .get();
  if (existing) return;

  const now = nowIso();
  db.prepare(
    `INSERT INTO admin_users
      (id, name, email, password_hash, avatar_url, password_changed_at, created_at, updated_at)
     VALUES (1, ?, ?, ?, '', NULL, ?, ?)`,
  ).run(ADMIN_NAME, ADMIN_EMAIL, hashPassword(ADMIN_PASSWORD), now, now);
}

function seedContent() {
  const seeded = db
    .prepare("SELECT value FROM meta WHERE key = 'seeded'")
    .get();
  if (seeded) return;

  const contactEmail = process.env.VITE_CONTACT_EMAIL || seedPortfolio.profile.email;
  const contactPhone = process.env.VITE_CONTACT_PHONE || seedPortfolio.profile.phone;
  const siteUrl = process.env.VITE_SITE_URL || seedPortfolio.profile.siteUrl;

  const profile = {
    ...seedPortfolio.profile,
    email: contactEmail,
    phone: contactPhone,
    siteUrl,
  };

  const socialLinks = seedPortfolio.socialLinks.map((link) =>
    link.platform === "Email" ? { ...link, url: `mailto:${contactEmail}` } : link,
  );

  const projects = seedPortfolio.projects.map((project) => {
    if (project.title === "Vishwas Sanitary Website" && process.env.VITE_PROJECT_URL) {
      return { ...project, liveUrl: process.env.VITE_PROJECT_URL };
    }
    if (project.title === "Snake Game" && process.env.VITE_GAME_URL) {
      return { ...project, liveUrl: process.env.VITE_GAME_URL };
    }
    return project;
  });

  const settings = {
    ...seedPortfolio.settings,
    contactText: seedPortfolio.settings.contactText.replace(
      seedPortfolio.profile.phone,
      contactPhone,
    ),
  };

  const now = nowIso();
  db.exec("BEGIN IMMEDIATE");
  try {
    db.prepare(
      `INSERT INTO profile
        (id, name, role, email, phone, site_url, intro, about_heading, about_text,
         about_tags, hero_image, about_image, updated_at)
       VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      profile.name,
      profile.role,
      profile.email,
      profile.phone,
      profile.siteUrl,
      profile.intro,
      profile.aboutHeading,
      profile.aboutText,
      JSON.stringify(profile.aboutTags),
      profile.heroImage,
      profile.aboutImage,
      now,
    );

    const insertSocial = db.prepare(
      `INSERT INTO social_links (platform, label, url, sort_order) VALUES (?, ?, ?, ?)`,
    );
    socialLinks.forEach((link, index) => {
      insertSocial.run(link.platform, link.label, link.url, index);
    });

    const insertSkill = db.prepare(
      `INSERT INTO skills (name, category, level, sort_order, created_at) VALUES (?, ?, ?, ?, ?)`,
    );
    seedPortfolio.skills.forEach((skill) => {
      insertSkill.run(skill.name, skill.category, skill.level, skill.sortOrder, now);
    });

    const insertEducation = db.prepare(
      `INSERT INTO education
        (institution, degree, start_year, end_year, status, description, sort_order, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    seedPortfolio.education.forEach((item) => {
      insertEducation.run(
        item.institution,
        item.degree,
        item.startYear || "",
        item.endYear || "",
        item.status,
        item.description,
        item.sortOrder,
        now,
      );
    });

    const insertProject = db.prepare(
      `INSERT INTO projects
        (title, description, image, tag, technologies, github_url, live_url, featured, sort_order, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    projects.forEach((project) => {
      insertProject.run(
        project.title,
        project.description,
        project.image,
        project.tag,
        JSON.stringify(project.technologies || []),
        project.githubUrl || "",
        project.liveUrl || "",
        project.featured ? 1 : 0,
        project.sortOrder,
        now,
      );
    });

    const insertSetting = db.prepare(`INSERT INTO settings (key, value) VALUES (?, ?)`);
    Object.entries(settings).forEach(([key, value]) => {
      insertSetting.run(key, Array.isArray(value) ? JSON.stringify(value) : String(value));
    });

    db.prepare(`INSERT INTO meta (key, value) VALUES ('seeded', ?)`).run(now);
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

// ---------------------------------------------------------------------------
// Mappers — backend agnostic (SQLite rows and Supabase rows both use
// snake_case column names).
// ---------------------------------------------------------------------------

export function mapAdmin(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    avatarUrl: row.avatar_url || "",
    passwordChangedAt: row.password_changed_at || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapProfile(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    role: row.role,
    email: row.email,
    phone: row.phone,
    siteUrl: row.site_url,
    intro: row.intro,
    aboutHeading: row.about_heading,
    aboutText: row.about_text,
    aboutTags: parseJson(row.about_tags, []),
    heroImage: row.hero_image,
    aboutImage: row.about_image,
    updatedAt: row.updated_at,
  };
}

export function mapSocialLink(row) {
  return {
    id: row.id,
    platform: row.platform,
    label: row.label,
    url: row.url,
    sortOrder: row.sort_order,
  };
}

export function mapSkill(row) {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    level: row.level,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
  };
}

export function mapEducation(row) {
  return {
    id: row.id,
    institution: row.institution,
    degree: row.degree,
    startYear: row.start_year,
    endYear: row.end_year,
    status: row.status,
    description: row.description,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
  };
}

export function mapProject(row) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    image: row.image,
    tag: row.tag,
    technologies: parseJson(row.technologies, []),
    githubUrl: row.github_url,
    liveUrl: row.live_url,
    featured: Boolean(row.featured),
    sortOrder: row.sort_order,
    createdAt: row.created_at,
  };
}

export function mapMessage(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    subject: row.subject,
    message: row.message,
    isRead: Boolean(row.is_read),
    createdAt: row.created_at,
  };
}

// ---------------------------------------------------------------------------
// Local SQLite helpers (fallback when Supabase is not configured).
// ---------------------------------------------------------------------------

function sqliteGetAdminByEmail(emailAddress) {
  const row = db
    .prepare("SELECT * FROM admin_users WHERE lower(email) = lower(?)")
    .get(String(emailAddress).trim());
  return row ?? null;
}

function sqliteGetAdminWithHash() {
  return db.prepare("SELECT * FROM admin_users WHERE id = 1").get();
}

function sqliteGetAdminById(id) {
  return db.prepare("SELECT * FROM admin_users WHERE id = ?").get(id);
}

function sqliteGetProfile() {
  return db.prepare("SELECT * FROM profile WHERE id = 1").get();
}

function sqliteGetSocialLinks() {
  return db
    .prepare("SELECT * FROM social_links ORDER BY sort_order ASC, id ASC")
    .all()
    .map(mapSocialLink);
}

function sqliteGetSkills() {
  return db
    .prepare("SELECT * FROM skills ORDER BY sort_order ASC, id ASC")
    .all()
    .map(mapSkill);
}

function sqliteGetSkill(id) {
  const row = db.prepare("SELECT * FROM skills WHERE id = ?").get(id);
  return row ? mapSkill(row) : null;
}

function sqliteGetEducation() {
  return db
    .prepare("SELECT * FROM education ORDER BY sort_order ASC, id ASC")
    .all()
    .map(mapEducation);
}

function sqliteGetEducationItem(id) {
  const row = db.prepare("SELECT * FROM education WHERE id = ?").get(id);
  return row ? mapEducation(row) : null;
}

function sqliteGetProjects() {
  return db
    .prepare("SELECT * FROM projects ORDER BY sort_order ASC, id ASC")
    .all()
    .map(mapProject);
}

function sqliteGetProject(id) {
  const row = db.prepare("SELECT * FROM projects WHERE id = ?").get(id);
  return row ? mapProject(row) : null;
}

async function sqliteGetUnreadMessageCount() {
  return Number(
    db
      .prepare("SELECT COUNT(*) AS count FROM messages WHERE is_read = 0")
      .get().count,
  );
}

async function sqliteGetMessages({ filter = "all", search = "" } = {}) {
  const clauses = [];
  const params = [];

  if (filter === "unread") {
    clauses.push("is_read = 0");
  } else if (filter === "read") {
    clauses.push("is_read = 1");
  }

  const query = String(search || "").trim();
  if (query) {
    const like = `%${query}%`;
    clauses.push(
      "(name LIKE ? OR email LIKE ? OR subject LIKE ? OR message LIKE ?)",
    );
    params.push(like, like, like, like);
  }

  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  const rows = db
    .prepare(
      `SELECT * FROM messages ${where}
       ORDER BY is_read ASC, created_at DESC
       LIMIT 500`,
    )
    .all(...params);

  return {
    messages: rows.map(mapMessage),
    unread: await sqliteGetUnreadMessageCount(),
    total: Number(db.prepare("SELECT COUNT(*) AS count FROM messages").get().count),
  };
}

function sqliteGetSettings() {
  const defaults = { ...seedPortfolio.settings };
  const rows = db.prepare("SELECT key, value FROM settings").all();
  const result = { ...defaults };
  const jsonKeys = new Set(["marqueeItems", "projectGalleryImages"]);

  for (const row of rows) {
    if (jsonKeys.has(row.key)) {
      result[row.key] = parseJson(row.value, defaults[row.key] || []);
    } else if (row.key === "theme") {
      result[row.key] = ALLOWED_THEMES.includes(row.value)
        ? row.value
        : defaults.theme;
    } else {
      result[row.key] = row.value;
    }
  }

  return result;
}

async function sqliteMessagesByDay() {
  const today = new Date();
  const start = new Date(
    Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()),
  );
  start.setUTCDate(start.getUTCDate() - 6);

  const rows = db
    .prepare("SELECT created_at FROM messages WHERE created_at >= ?")
    .all(start.toISOString());
  const counts = new Map();
  for (const row of rows) {
    const key = String(row.created_at).slice(0, 10);
    counts.set(key, (counts.get(key) || 0) + 1);
  }

  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(start);
    day.setUTCDate(start.getUTCDate() + index);
    const date = day.toISOString().slice(0, 10);
    return { date, count: counts.get(date) || 0 };
  });
}

async function sqliteGetStats() {
  const count = (table) =>
    Number(db.prepare(`SELECT COUNT(*) AS count FROM ${table}`).get().count);

  const profile = db.prepare("SELECT * FROM profile WHERE id = 1").get();
  const socialLinks = sqliteGetSocialLinks();
  const settings = sqliteGetSettings();

  const recentMessages = (
    await db
      .prepare("SELECT * FROM messages ORDER BY created_at DESC LIMIT 5")
      .all()
  ).map(mapMessage);

  const recentProjects = (
    await db
      .prepare("SELECT * FROM projects ORDER BY sort_order ASC, id DESC LIMIT 4")
      .all()
  ).map(mapProject);

  const skillsByCategory = (
    await db
      .prepare(
        `SELECT category, COUNT(*) AS count,
                 CAST(ROUND(AVG(level)) AS INTEGER) AS avg_level
          FROM skills
          GROUP BY category
          ORDER BY MIN(sort_order) ASC, category ASC`,
      )
      .all()
  ).map((row) => ({
    category: row.category,
    count: Number(row.count),
    avgLevel: Number(row.avg_level),
  }));

  return {
    counts: {
      projects: count("projects"),
      skills: count("skills"),
      education: count("education"),
      messages: count("messages"),
      unreadMessages: await sqliteGetUnreadMessageCount(),
    },
    recentMessages,
    recentProjects,
    messagesByDay: await sqliteMessagesByDay(),
    skillsByCategory,
    profileCompletion: profileCompletion(profile, socialLinks, settings),
  };
}

// ---------------------------------------------------------------------------
// Public async API — Supabase (Postgres) when configured, SQLite otherwise.
// ---------------------------------------------------------------------------

seedAdmin();
seedContent();

export async function getAdminByEmail(emailAddress) {
  const value = String(emailAddress || "").trim().toLowerCase();
  const supabase = getSupabase();
  if (supabase) {
    const { data, error } = await supabase
      .from("admin_users")
      .select("*")
      .eq("email", value)
      .single();
    if (error) return null;
    return data ?? null;
  }
  const row = db
    .prepare("SELECT * FROM admin_users WHERE lower(email) = lower(?)")
    .get(value);
  return row ?? null;
}

export async function getAdminWithHash() {
  const supabase = getSupabase();
  if (supabase) {
    const { data, error } = await supabase
      .from("admin_users")
      .select("*")
      .eq("id", 1)
      .single();
    if (error) return null;
    return data ?? null;
  }
  return sqliteGetAdminWithHash();
}

export async function getAdminById(id) {
  const supabase = getSupabase();
  if (supabase) {
    const { data, error } = await supabase
      .from("admin_users")
      .select("*")
      .eq("id", Number(id))
      .single();
    if (error) return null;
    return data ?? null;
  }
  const row = db.prepare("SELECT * FROM admin_users WHERE id = ?").get(Number(id));
  return row ?? null;
}

export async function getAdmin() {
  const row = await getAdminWithHash();
  return mapAdmin(row);
}

export async function getProfile() {
  const supabase = getSupabase();
  let row = null;
  if (supabase) {
    const { data, error } = await supabase
      .from("profile")
      .select("*")
      .eq("id", 1)
      .single();
    if (!error) row = data;
  } else {
    row = db.prepare("SELECT * FROM profile WHERE id = 1").get();
  }
  return mapProfile(row);
}

export async function getSocialLinks() {
  const supabase = getSupabase();
  if (supabase) {
    const { data } = await supabase
      .from("social_links")
      .select("*");
    const links = (data || []).map(mapSocialLink);
    return links.sort(
      (a, b) => a.sortOrder - b.sortOrder || a.id - b.id,
    );
  }
  const links = sqliteGetSocialLinks();
  return links.sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id);
}

export async function getSkills() {
  const supabase = getSupabase();
  if (supabase) {
    const { data } = await supabase.from("skills").select("*");
    return (data || []).map(mapSkill);
  }
  const rows = db.prepare("SELECT * FROM skills ORDER BY sort_order ASC, id ASC").all();
  return rows.map(mapSkill);
}

export async function getSkill(id) {
  const supabase = getSupabase();
  const numericId = Number(id);
  if (supabase) {
    const { data, error } = await supabase
      .from("skills")
      .select("*")
      .eq("id", numericId)
      .single();
    if (error) return null;
    return data ? mapSkill(data) : null;
  }
  const row = db.prepare("SELECT * FROM skills WHERE id = ?").get(numericId);
  return row ? mapSkill(row) : null;
}

export async function getEducation() {
  const supabase = getSupabase();
  if (supabase) {
    const { data } = await supabase.from("education").select("*");
    return (data || []).map(mapEducation);
  }
  const rows = db
    .prepare("SELECT * FROM education ORDER BY sort_order ASC, id ASC")
    .all();
  return rows.map(mapEducation);
}

export async function getEducationItem(id) {
  const supabase = getSupabase();
  const numericId = Number(id);
  if (supabase) {
    const { data, error } = await supabase
      .from("education")
      .select("*")
      .eq("id", numericId)
      .single();
    if (error) return null;
    return data ? mapEducation(data) : null;
  }
  const row = db.prepare("SELECT * FROM education WHERE id = ?").get(numericId);
  return row ? mapEducation(row) : null;
}

export async function getProjects() {
  const supabase = getSupabase();
  if (supabase) {
    const { data } = await supabase.from("projects").select("*");
    const projects = (data || []).map(mapProject);
    return projects.sort(
      (a, b) => a.sortOrder - b.sortOrder || b.id - a.id,
    );
  }
  const rows = db
    .prepare("SELECT * FROM projects ORDER BY sort_order ASC, id ASC")
    .all();
  const projects = rows.map(mapProject);
  return projects.sort((a, b) => a.sortOrder - b.sortOrder || b.id - a.id);
}

export async function getProject(id) {
  const supabase = getSupabase();
  const numericId = Number(id);
  if (supabase) {
    const { data, error } = await supabase
      .from("projects")
      .select("*")
      .eq("id", numericId)
      .single();
    if (error) return null;
    return data ? mapProject(data) : null;
  }
  const row = db.prepare("SELECT * FROM projects WHERE id = ?").get(numericId);
  return row ? mapProject(row) : null;
}

export async function getUnreadMessageCount() {
  const supabase = getSupabase();
  if (supabase) {
    const { count, error } = await supabase
      .from("messages")
      .select("id", { count: "exact", head: true })
      .eq("is_read", false);
    if (error) return 0;
    return count ?? 0;
  }
  return sqliteGetUnreadMessageCount();
}

export async function getMessages({ filter = "all", search = "" } = {}) {
  const supabase = getSupabase();
  const messageFilter = filter === "unread" || filter === "read" ? filter : "all";

  if (supabase) {
    let query = supabase.from("messages").select("*");
    if (messageFilter === "unread") {
      query = query.eq("is_read", false);
    } else if (messageFilter === "read") {
      query = query.eq("is_read", true);
    }
    const queryText = String(search || "").trim();
    if (queryText) {
      const like = `%${queryText}%`;
      query = query.or(
        `name.ilike.${like},email.ilike.${like},subject.ilike.${like},message.ilike.${like}`,
      );
    }
    const { data, error } = await query
      .order("is_read", { ascending: true })
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) throw error;
    const messages = (data || []).map(mapMessage);
    const unread = await getUnreadMessageCount();
    const total = await countTable("messages");
    return { messages, unread, total };
  }

  const rows = await sqliteGetMessages({ filter, search });
  return rows;
}

export async function countTable(table) {
  const supabase = getSupabase();
  if (supabase) {
    const { count, error } = await supabase
      .from(table)
      .select("id", { count: "exact", head: true });
    if (error) return 0;
    return count ?? 0;
  }
  const value = db.prepare(`SELECT COUNT(*) AS count FROM ${table}`).get();
  return Number(value.count);
}

export async function getMessage(id) {
  const supabase = getSupabase();
  const numericId = Number(id);
  if (supabase) {
    const { data, error } = await supabase
      .from("messages")
      .select("*")
      .eq("id", numericId)
      .single();
    if (error) return null;
    return data ? mapMessage(data) : null;
  }
  const row = db.prepare("SELECT * FROM messages WHERE id = ?").get(numericId);
  return row ? mapMessage(row) : null;
}

export async function saveMessage({ name, email, subject, message }) {
  const supabase = getSupabase();
  const now = nowIso();
  if (supabase) {
    const { data, error } = await supabase
      .from("messages")
      .insert({
        name,
        email,
        subject: subject || "Portfolio enquiry",
        message,
        is_read: false,
        created_at: now,
      })
      .select()
      .single();
    if (error) throw error;
    return data ? mapMessage(data) : null;
  }
  const result = db
    .prepare(
      `INSERT INTO messages (name, email, subject, message, is_read, created_at)
       VALUES (?, ?, ?, ?, 0, ?)`,
    )
    .run(name, email, subject || "Portfolio enquiry", message, now);
  const row = db.prepare("SELECT * FROM messages WHERE id = ?").get(
    Number(result.lastInsertRowid),
  );
  return row ? mapMessage(row) : null;
}

export async function markMessageRead(id, isRead) {
  const supabase = getSupabase();
  const numericId = Number(id);
  if (supabase) {
    const { data, error } = await supabase
      .from("messages")
      .update({ is_read: Boolean(isRead) })
      .eq("id", numericId)
      .select()
      .single();
    if (error) throw error;
    return data ? mapMessage(data) : null;
  }
  db.prepare("UPDATE messages SET is_read = ? WHERE id = ?").run(
    Boolean(isRead) ? 1 : 0,
    numericId,
  );
  const row = db.prepare("SELECT * FROM messages WHERE id = ?").get(numericId);
  return row ? mapMessage(row) : null;
}

export async function deleteMessage(id) {
  const supabase = getSupabase();
  const numericId = Number(id);
  if (supabase) {
    const { error } = await supabase.from("messages").delete().eq("id", numericId);
    if (error) throw error;
    return;
  }
  db.prepare("DELETE FROM messages WHERE id = ?").run(numericId);
}

export async function markAllMessagesRead() {
  const supabase = getSupabase();
  if (supabase) {
    const { count, error } = await supabase
      .from("messages")
      .select("id", { count: "exact", head: true })
      .eq("is_read", false);
    if (error) return { ok: false, updated: 0, unread: 0 };
    await supabase.from("messages").update({ is_read: true }).gte("id", 0);
    const { count: remaining } = await supabase
      .from("messages")
      .select("id", { count: "exact", head: true })
      .eq("is_read", false);
    return { ok: true, updated: count ?? 0, unread: remaining ?? 0 };
  }
  const result = db.prepare("UPDATE messages SET is_read = 1").run();
  const unread = await sqliteGetUnreadMessageCount();
  return { ok: true, updated: Number(result.changes), unread };
}

export async function getSettings() {
  const defaults = { ...seedPortfolio.settings };
  const result = { ...defaults };
  const jsonKeys = new Set(["marqueeItems", "projectGalleryImages"]);
  const supabase = getSupabase();

  if (supabase) {
    const { data } = await supabase.from("settings").select("key, value");
    for (const row of data || []) {
      if (jsonKeys.has(row.key)) {
        result[row.key] = parseJson(row.value, defaults[row.key] || []);
      } else if (row.key === "theme") {
        result[row.key] = ALLOWED_THEMES.includes(row.value)
          ? row.value
          : defaults.theme;
      } else {
        result[row.key] = row.value;
      }
    }
  } else {
    const rows = db.prepare("SELECT key, value FROM settings").all();
    for (const row of rows) {
      if (jsonKeys.has(row.key)) {
        result[row.key] = parseJson(row.value, defaults[row.key] || []);
      } else if (row.key === "theme") {
        result[row.key] = ALLOWED_THEMES.includes(row.value)
          ? row.value
          : defaults.theme;
      } else {
        result[row.key] = row.value;
      }
    }
  }

  return result;
}

export async function getPortfolio() {
  const [profile, socialLinks, skills, education, projects, settings, blogs] =
    await Promise.all([
      getProfile(),
      getSocialLinks(),
      getSkills(),
      getEducation(),
      getProjects(),
      getSettings(),
      getPublishedBlogs(),
    ]);
  return { profile, socialLinks, skills, education, projects, settings, blogs };
}

function profileCompletion(profile, socialLinks, settings) {
  const checks = [
    profile?.name,
    profile?.role,
    profile?.email,
    profile?.phone,
    profile?.intro,
    profile?.aboutText,
    profile?.aboutTags?.length,
    profile?.heroImage,
    profile?.aboutImage,
    socialLinks.length,
    settings.seoTitle,
    settings.seoDescription,
  ];
  const filled = checks.filter(Boolean).length;
  return Math.round((filled / checks.length) * 100);
}

export async function getStats() {
  const [profile, socialLinks, settings, skills, education, projects, messages] =
    await Promise.all([
      getProfile(),
      getSocialLinks(),
      getSettings(),
      getSkills(),
      getEducation(),
      getProjects(),
      getMessages({ filter: "all" }),
    ]);

  const skillsByCategory = groupSkillsByCategory(skills);
  const recentMessages = await getRecentMessages();
  const recentProjects = await getRecentProjects();

  return {
    counts: {
      projects: await countTable("projects"),
      skills: await countTable("skills"),
      education: await countTable("education"),
      messages: await countTable("messages"),
      blogs: await countTable("blogs"),
      unreadMessages: messages.unread,
    },
    recentMessages,
    recentProjects,
    messagesByDay: await messagesByDay(),
    skillsByCategory,
    profileCompletion: profileCompletion(profile, socialLinks, settings),
  };
}

function groupSkillsByCategory(skills) {
  const groups = new Map();
  for (const skill of skills) {
    const key = skill.category || "Other";
    const group = groups.get(key) || {
      category: key,
      count: 0,
      totalLevel: 0,
      minSort: Infinity,
    };
    group.count += 1;
    group.totalLevel += Number(skill.level) || 0;
    group.minSort = Math.min(group.minSort, Number(skill.sortOrder) || 0);
    groups.set(key, group);
  }
  return Array.from(groups.values())
    .sort((a, b) => a.minSort - b.minSort || a.category.localeCompare(b.category))
    .map((group) => ({
      category: group.category,
      count: group.count,
      avgLevel: group.count ? Math.round(group.totalLevel / group.count) : 0,
    }));
}

async function getRecentMessages() {
  const supabase = getSupabase();
  if (supabase) {
    const { data } = await supabase
      .from("messages")
      .select("*");
    const messages = (data || []).map(mapMessage);
    return messages.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    ).slice(0, 5);
  }
  const rows = await db
    .prepare("SELECT * FROM messages ORDER BY created_at DESC LIMIT 5")
    .all();
  return rows.map(mapMessage);
}

async function getRecentProjects() {
  const supabase = getSupabase();
  if (supabase) {
    const { data } = await supabase.from("projects").select("*");
    const projects = (data || []).map(mapProject);
    return projects
      .sort((a, b) => a.sortOrder - b.sortOrder || b.id - a.id)
      .slice(0, 4);
  }
  const rows = await db
    .prepare("SELECT * FROM projects ORDER BY sort_order ASC, id DESC LIMIT 4")
    .all();
  return rows.map(mapProject);
}

async function messagesByDay() {
  const today = new Date();
  const start = new Date(
    Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()),
  );
  start.setUTCDate(start.getUTCDate() - 6);
  const startIso = start.toISOString();

  const supabase = getSupabase();
  let rows = [];
  if (supabase) {
    const { data } = await supabase
      .from("messages")
      .select("created_at")
      .gte("created_at", startIso);
    rows = data || [];
  } else {
    rows = db.prepare("SELECT created_at FROM messages WHERE created_at >= ?").all(startIso);
  }

  const counts = new Map();
  for (const row of rows) {
    const key = String(row.created_at).slice(0, 10);
    counts.set(key, (counts.get(key) || 0) + 1);
  }

  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(start);
    day.setUTCDate(start.getUTCDate() + index);
    const date = day.toISOString().slice(0, 10);
    return { date, count: counts.get(date) || 0 };
  });
}

// ---------------------------------------------------------------------------
// Save / write operations (Supabase or SQLite).
// ---------------------------------------------------------------------------

export async function saveProfile(profile, socialLinks) {
  const supabase = getSupabase();
  if (supabase) {
    const { error } = await supabase.from("profile").upsert({
      id: 1,
      name: profile.name,
      role: profile.role,
      email: profile.email,
      phone: profile.phone,
      site_url: profile.siteUrl,
      intro: profile.intro,
      about_heading: profile.aboutHeading,
      about_text: profile.aboutText,
      about_tags: JSON.stringify(profile.aboutTags || []),
      hero_image: profile.heroImage,
      about_image: profile.aboutImage,
      updated_at: nowIso(),
    });
    if (error) throw error;

    if (socialLinks) {
      const { data } = await supabase.from("social_links").select("id");
      const ids = (data || []).map((row) => row.id);
      if (ids.length) {
        const { error: delError } = await supabase
          .from("social_links")
          .delete()
          .in("id", ids);
        if (delError) throw delError;
      }
      if (socialLinks.length) {
        const { error: insertError } = await supabase.from("social_links").insert(
          socialLinks.map((link, index) => ({
            platform: link.platform,
            label: link.label,
            url: link.url,
            sort_order: link.sortOrder ?? index,
          })),
        );
        if (insertError) throw insertError;
      }
    }
    return;
  }

  db.exec("BEGIN IMMEDIATE");
  try {
    db.prepare(
      `UPDATE profile SET
        name = ?, role = ?, email = ?, phone = ?, site_url = ?, intro = ?,
        about_heading = ?, about_text = ?, about_tags = ?, hero_image = ?,
        about_image = ?, updated_at = ?
       WHERE id = 1`,
    ).run(
      profile.name,
      profile.role,
      profile.email,
      profile.phone,
      profile.siteUrl,
      profile.intro,
      profile.aboutHeading,
      profile.aboutText,
      JSON.stringify(profile.aboutTags),
      profile.heroImage,
      profile.aboutImage,
      nowIso(),
    );

    if (socialLinks) {
      db.prepare("DELETE FROM social_links").run();
      const insert = db.prepare(
        `INSERT INTO social_links (platform, label, url, sort_order) VALUES (?, ?, ?, ?)`,
      );
      socialLinks.forEach((link, index) => {
        insert.run(link.platform, link.label, link.url, index);
      });
    }

    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export async function saveSettings(settings) {
  const supabase = getSupabase();
  if (supabase) {
    for (const [key, value] of Object.entries(settings)) {
      const serialized = Array.isArray(value) ? JSON.stringify(value) : String(value);
      const { error } = await supabase.from("settings").upsert({ key, value: serialized });
      if (error) throw error;
    }
    return;
  }

  const statement = db.prepare(
    `INSERT INTO settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
  );
  db.exec("BEGIN IMMEDIATE");
  try {
    for (const [key, value] of Object.entries(settings)) {
      statement.run(
        key,
        Array.isArray(value) ? JSON.stringify(value) : String(value),
      );
    }
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export async function setSetting(key, value) {
  const supabase = getSupabase();
  if (supabase) {
    const { error } = await supabase
      .from("settings")
      .upsert({ key, value: Array.isArray(value) ? JSON.stringify(value) : String(value) });
    if (error) throw error;
    return;
  }
  db.prepare(
    `INSERT INTO settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
  ).run(key, String(value));
}

export async function nextSortOrder(table) {
  const supabase = getSupabase();
  if (supabase) {
    const { data } = await supabase
      .from(table)
      .select("sort_order")
      .order("sort_order", { ascending: false })
      .limit(1);
    const value = Number(data?.[0]?.sort_order || 0);
    return value + 1;
  }
  const row = await db
    .prepare(`SELECT COALESCE(MAX(sort_order), 0) AS value FROM ${table}`)
    .get();
  return Number(row.value) + 1;
}

// ---------------------------------------------------------------------------
// Admin writes
// ---------------------------------------------------------------------------

export async function updateAdminProfile({ name, email, avatarUrl }) {
  const supabase = getSupabase();
  if (supabase) {
    const { data, error } = await supabase
      .from("admin_users")
      .update({
        name,
        email,
        avatar_url: avatarUrl,
        updated_at: nowIso(),
      })
      .eq("id", 1)
      .select()
      .single();
    if (error) throw error;
    return data ? mapAdmin(data) : await getAdmin();
  }

  db.prepare(
    `UPDATE admin_users SET name = ?, email = ?, avatar_url = ?, updated_at = ?
     WHERE id = 1`,
  ).run(name, email, avatarUrl, nowIso());
  const row = await getAdmin();
  return row;
}

export async function updateAdminPassword({ passwordHash, passwordChangedAt }) {
  const supabase = getSupabase();
  if (supabase) {
    const { error } = await supabase
      .from("admin_users")
      .update({
        password_hash: passwordHash,
        password_changed_at: passwordChangedAt,
        updated_at: nowIso(),
      })
      .eq("id", 1);
    if (error) throw error;
    return;
  }

  db.prepare(
    `UPDATE admin_users
     SET password_hash = ?, password_changed_at = ?, updated_at = ?
     WHERE id = 1`,
  ).run(passwordHash, passwordChangedAt, nowIso());
}

// ---------------------------------------------------------------------------
// Skills writes
// ---------------------------------------------------------------------------

export async function saveSkill({ name, category, level, sortOrder }) {
  const supabase = getSupabase();
  if (supabase) {
    const { data, error } = await supabase
      .from("skills")
      .insert({
        name,
        category,
        level,
        sort_order: sortOrder,
        created_at: nowIso(),
      })
      .select()
      .single();
    if (error) throw error;
    return data ? mapSkill(data) : null;
  }
  const result = db
    .prepare(
      `INSERT INTO skills (name, category, level, sort_order, created_at) VALUES (?, ?, ?, ?, ?)`,
    )
    .run(name, category, level, sortOrder, nowIso());
  const row = db.prepare("SELECT * FROM skills WHERE id = ?").get(
    Number(result.lastInsertRowid),
  );
  return row ? mapSkill(row) : null;
}

export async function updateSkill(id, { name, category, level, sortOrder }) {
  const supabase = getSupabase();
  const numericId = Number(id);
  if (supabase) {
    const { data, error } = await supabase
      .from("skills")
      .update({ name, category, level, sort_order: sortOrder })
      .eq("id", numericId)
      .select()
      .single();
    if (error) throw error;
    return data ? mapSkill(data) : null;
  }
  db.prepare(
    `UPDATE skills SET name = ?, category = ?, level = ?, sort_order = ? WHERE id = ?`,
  ).run(name, category, level, sortOrder, numericId);
  const row = db.prepare("SELECT * FROM skills WHERE id = ?").get(numericId);
  return row ? mapSkill(row) : null;
}

export async function deleteSkill(id) {
  const supabase = getSupabase();
  const numericId = Number(id);
  if (supabase) {
    const { error } = await supabase.from("skills").delete().eq("id", numericId);
    if (error) throw error;
    return;
  }
  db.prepare("DELETE FROM skills WHERE id = ?").run(numericId);
}

// ---------------------------------------------------------------------------
// Education writes
// ---------------------------------------------------------------------------

export async function saveEducation(item) {
  const supabase = getSupabase();
  if (supabase) {
    const { data, error } = await supabase
      .from("education")
      .insert({
        institution: item.institution,
        degree: item.degree,
        start_year: item.startYear || "",
        end_year: item.endYear || "",
        status: item.status,
        description: item.description,
        sort_order: item.sortOrder,
        created_at: nowIso(),
      })
      .select()
      .single();
    if (error) throw error;
    return data ? mapEducation(data) : null;
  }
  const result = db
    .prepare(
      `INSERT INTO education
        (institution, degree, start_year, end_year, status, description, sort_order, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      item.institution,
      item.degree,
      item.startYear || "",
      item.endYear || "",
      item.status,
      item.description,
      item.sortOrder,
      nowIso(),
    );
  const row = db.prepare("SELECT * FROM education WHERE id = ?").get(
    Number(result.lastInsertRowid),
  );
  return row ? mapEducation(row) : null;
}

export async function updateEducation(id, item) {
  const supabase = getSupabase();
  const numericId = Number(id);
  if (supabase) {
    const { data, error } = await supabase
      .from("education")
      .update({
        institution: item.institution,
        degree: item.degree,
        start_year: item.startYear || "",
        end_year: item.endYear || "",
        status: item.status,
        description: item.description,
        sort_order: item.sortOrder,
      })
      .eq("id", numericId)
      .select()
      .single();
    if (error) throw error;
    return data ? mapEducation(data) : null;
  }
  db.prepare(
    `UPDATE education SET
      institution = ?, degree = ?, start_year = ?, end_year = ?, status = ?,
      description = ?, sort_order = ?
     WHERE id = ?`,
  ).run(
    item.institution,
    item.degree,
    item.startYear || "",
    item.endYear || "",
    item.status,
    item.description,
    item.sortOrder,
    numericId,
  );
  const row = db.prepare("SELECT * FROM education WHERE id = ?").get(numericId);
  return row ? mapEducation(row) : null;
}

export async function deleteEducation(id) {
  const supabase = getSupabase();
  const numericId = Number(id);
  if (supabase) {
    const { error } = await supabase.from("education").delete().eq("id", numericId);
    if (error) throw error;
    return;
  }
  db.prepare("DELETE FROM education WHERE id = ?").run(numericId);
}

// ---------------------------------------------------------------------------
// Project writes
// ---------------------------------------------------------------------------

export async function saveProject(project) {
  const supabase = getSupabase();
  if (supabase) {
    const { data, error } = await supabase
      .from("projects")
      .insert({
        title: project.title,
        description: project.description,
        image: project.image,
        tag: project.tag,
        technologies: JSON.stringify(project.technologies || []),
        github_url: project.githubUrl,
        live_url: project.liveUrl,
        featured: project.featured ? 1 : 0,
        sort_order: project.sortOrder,
        created_at: nowIso(),
      })
      .select()
      .single();
    if (error) throw error;
    return data ? mapProject(data) : null;
  }
  const result = db
    .prepare(
      `INSERT INTO projects
        (title, description, image, tag, technologies, github_url, live_url, featured, sort_order, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      project.title,
      project.description,
      project.image,
      project.tag,
      JSON.stringify(project.technologies || []),
      project.githubUrl,
      project.liveUrl,
      project.featured ? 1 : 0,
      project.sortOrder,
      nowIso(),
    );
  const row = db.prepare("SELECT * FROM projects WHERE id = ?").get(
    Number(result.lastInsertRowid),
  );
  return row ? mapProject(row) : null;
}

export async function updateProject(id, project, _removeImage) {
  const supabase = getSupabase();
  const numericId = Number(id);
  if (supabase) {
    const { data, error } = await supabase
      .from("projects")
      .update({
        title: project.title,
        description: project.description,
        image: project.image,
        tag: project.tag,
        technologies: JSON.stringify(project.technologies || []),
        github_url: project.githubUrl,
        live_url: project.liveUrl,
        featured: project.featured ? 1 : 0,
        sort_order: project.sortOrder,
      })
      .eq("id", numericId)
      .select()
      .single();
    if (error) throw error;
    return data ? mapProject(data) : null;
  }
  db.prepare(
    `UPDATE projects SET
      title = ?, description = ?, image = ?, tag = ?, technologies = ?,
      github_url = ?, live_url = ?, featured = ?, sort_order = ?
     WHERE id = ?`,
  ).run(
    project.title,
    project.description,
    project.image,
    project.tag,
    JSON.stringify(project.technologies || []),
    project.githubUrl,
    project.liveUrl,
    project.featured ? 1 : 0,
    project.sortOrder,
    numericId,
  );
  const row = db.prepare("SELECT * FROM projects WHERE id = ?").get(numericId);
  return row ? mapProject(row) : null;
}

export async function deleteProject(id) {
  const supabase = getSupabase();
  const numericId = Number(id);
  if (supabase) {
    const { error } = await supabase.from("projects").delete().eq("id", numericId);
    if (error) throw error;
    return;
  }
  db.prepare("DELETE FROM projects WHERE id = ?").run(numericId);
}

// ---------------------------------------------------------------------------
// Sessions
// ---------------------------------------------------------------------------

export async function createSessionRow({ adminId, tokenHash, expiresAt, userAgent }) {
  const supabase = getSupabase();
  const now = nowIso();
  if (supabase) {
    const { error } = await supabase.from("sessions").delete().lt("expires_at", now);
    if (error) throw error;
    const { error: insertError } = await supabase.from("sessions").insert({
      admin_id: adminId,
      token_hash: tokenHash,
      expires_at: expiresAt,
      created_at: now,
      user_agent: userAgent,
    });
    if (insertError) throw insertError;

    const { data } = await supabase
      .from("sessions")
      .select("id, created_at")
      .eq("admin_id", adminId)
      .order("created_at", { ascending: false });
    const stale = (data || []).slice(10).map((row) => row.id);
    if (stale.length) {
      const { error: delError } = await supabase.from("sessions").delete().in("id", stale);
      if (delError) throw delError;
    }
    return;
  }
  db.prepare("DELETE FROM sessions WHERE expires_at <= ?").run(now);
  db.prepare(
    `INSERT INTO sessions (admin_id, token_hash, expires_at, created_at, user_agent)
     VALUES (?, ?, ?, ?, ?)`,
  ).run(adminId, tokenHash, expiresAt, now, userAgent);
  const sessions = db
    .prepare("SELECT id FROM sessions WHERE admin_id = ? ORDER BY created_at DESC")
    .all(adminId);
  for (const session of sessions.slice(10)) {
    db.prepare("DELETE FROM sessions WHERE id = ?").run(session.id);
  }
}

export async function getSessionByTokenHash(tokenHash) {
  const supabase = getSupabase();
  if (supabase) {
    const { data, error } = await supabase
      .from("sessions")
      .select("id, expires_at, admin_id, created_at, user_agent")
      .eq("token_hash", tokenHash)
      .single();
    if (error) return null;
    if (!data) return null;
    if (Date.parse(data.expires_at) <= Date.now()) {
      await deleteSessionByTokenHash(tokenHash);
      return null;
    }
    return {
      sessionId: data.id,
      expiresAt: data.expires_at,
      adminId: data.admin_id,
    };
  }
  const row = db
    .prepare(
      `SELECT s.id AS session_id, s.expires_at, s.admin_id, a.*
       FROM sessions s
       JOIN admin_users a ON a.id = s.admin_id
       WHERE s.token_hash = ?`,
    )
    .get(tokenHash);
  if (!row) return null;
  if (Date.parse(row.expires_at) <= Date.now()) {
    await db.prepare("DELETE FROM sessions WHERE id = ?").run(row.session_id);
    return null;
  }
  return { sessionId: row.session_id, expiresAt: row.expires_at, adminId: row.admin_id };
}

export async function deleteSessionByTokenHash(tokenHash) {
  const supabase = getSupabase();
  if (supabase) {
    const { error } = await supabase
      .from("sessions")
      .delete()
      .eq("token_hash", tokenHash);
    if (error) throw error;
    return;
  }
  db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(tokenHash);
}

export async function deleteSessionsByAdminId(adminId) {
  const supabase = getSupabase();
  const numericAdminId = Number(adminId);
  if (supabase) {
    const { error } = await supabase
      .from("sessions")
      .delete()
      .eq("admin_id", numericAdminId);
    if (error) throw error;
    return;
  }
  db.prepare("DELETE FROM sessions WHERE admin_id = ?").run(numericAdminId);
}

export async function deleteExpiredSessions() {
  const supabase = getSupabase();
  const now = nowIso();
  if (supabase) {
    const { error } = await supabase.from("sessions").delete().lt("expires_at", now);
    if (error) throw error;
    return;
  }
  db.prepare("DELETE FROM sessions WHERE expires_at <= ?").run(now);
}

// ---------------------------------------------------------------------------
// Messages export
// ---------------------------------------------------------------------------

export async function getMessagesForExport() {
  const supabase = getSupabase();
  if (supabase) {
    const { data } = await supabase.from("messages").select("*");
    return (data || []).map(mapMessage);
  }
  const rows = db
    .prepare("SELECT * FROM messages ORDER BY created_at DESC")
    .all();
  return rows.map(mapMessage);
}

// ---------------------------------------------------------------------------
// Misc
// ---------------------------------------------------------------------------

export function closeDatabase() {
  try {
    db.close();
  } catch {
    // Already closed.
  }
}


// ---------------------------------------------------------------------------
// Blogs
// ---------------------------------------------------------------------------

export const BLOG_STATUSES = ["draft", "scheduled", "published"];

/** Map a SQL/Supabase row to the API shape (camelCase, parsed JSON arrays). */
export function mapBlog(row) {
  return {
    id: row.id,
    slug: row.slug || "",
    title: row.title || "",
    metaTitle: row.meta_title || "",
    metaDescription: row.meta_description || "",
    excerpt: row.excerpt || "",
    content: row.content || "",
    // Field 12: only an image link is stored, never image data.
    coverImage: row.cover_image || "",
    imageAlt: row.image_alt || "",
    category: row.category || "",
    tags: parseJson(row.tags, []),
    focusKeyword: row.focus_keyword || "",
    experienceNotes: parseJson(row.experience_notes, []),
    targetReader: row.target_reader || "",
    language: row.language || "English",
    faqs: parseJson(row.faqs, []),
    internalLinks: parseJson(row.internal_links, []),
    factsToCheck: parseJson(row.facts_to_check, []),
    status: BLOG_STATUSES.includes(row.status) ? row.status : "draft",
    scheduledAt: row.scheduled_at || "",
    factsChecked: Boolean(row.facts_checked),
    noindex: Boolean(row.noindex),
    authorName: row.author_name || "",
    publishedAt: row.published_at || "",
    createdAt: row.created_at || "",
    updatedAt: row.updated_at || "",
  };
}

const BLOG_COLUMNS = {
  slug: "slug",
  title: "title",
  metaTitle: "meta_title",
  metaDescription: "meta_description",
  excerpt: "excerpt",
  content: "content",
  coverImage: "cover_image",
  imageAlt: "image_alt",
  category: "category",
  tags: "tags",
  focusKeyword: "focus_keyword",
  experienceNotes: "experience_notes",
  targetReader: "target_reader",
  language: "language",
  faqs: "faqs",
  internalLinks: "internal_links",
  factsToCheck: "facts_to_check",
  status: "status",
  scheduledAt: "scheduled_at",
  factsChecked: "facts_checked",
  noindex: "noindex",
  authorName: "author_name",
  publishedAt: "published_at",
};

const BLOG_JSON_FIELDS = new Set(["tags", "experienceNotes", "faqs", "internalLinks", "factsToCheck"]);
const BLOG_BOOL_FIELDS = new Set(["factsChecked", "noindex"]);

function blogColumnValue(key, value) {
  if (BLOG_JSON_FIELDS.has(key)) return JSON.stringify(Array.isArray(value) ? value : []);
  if (BLOG_BOOL_FIELDS.has(key)) return value ? 1 : 0;
  return value ?? "";
}

/** Published = explicitly published, or scheduled time reached (field 19). */
function publishedFilterSql(alias = "") {
  const col = (name) => `${alias ? `${alias}.` : ""}${name}`;
  return `(${col("status")} = 'published' OR (${col("status")} = 'scheduled' AND ${col("scheduled_at")} != '' AND ${col("scheduled_at")} <= ?))`;
}

export async function getBlogs() {
  const supabase = getSupabase();
  if (supabase) {
    const { data } = await supabase.from("blogs").select("*");
    return (data || []).map(mapBlog).sort(sortBlogs);
  }
  const rows = db.prepare("SELECT * FROM blogs").all();
  return rows.map(mapBlog).sort(sortBlogs);
}

function sortBlogs(a, b) {
  // Newest first; drafts after published on ties.
  const aDate = Date.parse(a.publishedAt || a.createdAt || "") || 0;
  const bDate = Date.parse(b.publishedAt || b.createdAt || "") || 0;
  return bDate - aDate;
}

/** Public list: published (or scheduled-and-due) blogs, newest first. */
export async function getPublishedBlogs() {
  const supabase = getSupabase();
  const now = nowIso();
  if (supabase) {
    const { data } = await supabase.from("blogs").select("*");
    return (data || [])
      .map(mapBlog)
      .filter((post) => isBlogLive(post, now))
      .sort(sortBlogs);
  }
  const rows = db
    .prepare(`SELECT * FROM blogs WHERE ${publishedFilterSql()}`)
    .all(now);
  return rows.map(mapBlog).sort(sortBlogs);
}

export function isBlogLive(post, now = nowIso()) {
  if (post.status === "published") return true;
  if (post.status === "scheduled") {
    return Boolean(post.scheduledAt) && Date.parse(post.scheduledAt) <= Date.parse(now);
  }
  return false;
}

export async function getPublishedBlogSlugs() {
  const posts = await getPublishedBlogs();
  return posts.map((post) => post.slug);
}

export async function getBlog(id) {
  const supabase = getSupabase();
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) return null;
  if (supabase) {
    const { data, error } = await supabase
      .from("blogs")
      .select("*")
      .eq("id", numericId)
      .single();
    if (error) return null;
    return data ? mapBlog(data) : null;
  }
  const row = db.prepare("SELECT * FROM blogs WHERE id = ?").get(numericId);
  return row ? mapBlog(row) : null;
}

export async function getBlogBySlug(slug) {
  const supabase = getSupabase();
  if (supabase) {
    const { data, error } = await supabase
      .from("blogs")
      .select("*")
      .eq("slug", String(slug))
      .single();
    if (error) return null;
    return data ? mapBlog(data) : null;
  }
  const row = db.prepare("SELECT * FROM blogs WHERE slug = ?").get(String(slug));
  return row ? mapBlog(row) : null;
}

export async function blogSlugExists(slug, excludeId = null) {
  const supabase = getSupabase();
  const value = String(slug);
  if (supabase) {
    let query = supabase.from("blogs").select("id").eq("slug", value);
    const { data } = await query;
    return (data || []).some((row) => !excludeId || Number(row.id) !== Number(excludeId));
  }
  const row = excludeId
    ? db.prepare("SELECT id FROM blogs WHERE slug = ? AND id != ?").get(value, Number(excludeId))
    : db.prepare("SELECT id FROM blogs WHERE slug = ?").get(value);
  return Boolean(row);
}

export async function saveBlog(blog) {
  const supabase = getSupabase();
  const now = nowIso();
  const row = { created_at: now, updated_at: now };
  for (const key of Object.keys(BLOG_COLUMNS)) {
    if (blog[key] !== undefined) row[BLOG_COLUMNS[key]] = blogColumnValue(key, blog[key]);
  }
  if (supabase) {
    const { data, error } = await supabase.from("blogs").insert(row).select().single();
    if (error) throw error;
    return data ? mapBlog(data) : null;
  }
  const keys = Object.keys(row);
  const result = db
    .prepare(`INSERT INTO blogs (${keys.join(", ")}) VALUES (${keys.map(() => "?").join(", ")})`)
    .run(...keys.map((key) => row[key]));
  return getBlog(Number(result.lastInsertRowid));
}

export async function updateBlog(id, patch) {
  const supabase = getSupabase();
  const numericId = Number(id);
  const row = { updated_at: nowIso() }; // updated date changes every edit (field 23)
  for (const key of Object.keys(BLOG_COLUMNS)) {
    if (patch[key] !== undefined) row[BLOG_COLUMNS[key]] = blogColumnValue(key, patch[key]);
  }
  if (supabase) {
    const { data, error } = await supabase
      .from("blogs")
      .update(row)
      .eq("id", numericId)
      .select()
      .single();
    if (error) throw error;
    return data ? mapBlog(data) : null;
  }
  const keys = Object.keys(row);
  db.prepare(`UPDATE blogs SET ${keys.map((key) => `${key} = ?`).join(", ")} WHERE id = ?`)
    .run(...keys.map((key) => row[key]), numericId);
  return getBlog(numericId);
}

export async function deleteBlog(id) {
  const supabase = getSupabase();
  const numericId = Number(id);
  if (supabase) {
    const { error } = await supabase.from("blogs").delete().eq("id", numericId);
    if (error) throw error;
    return;
  }
  db.prepare("DELETE FROM blogs WHERE id = ?").run(numericId);
}
