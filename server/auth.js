import { createHash, randomBytes } from "node:crypto";
import {
  COOKIE_SAME_SITE,
  SESSION_COOKIE,
  SESSION_TTL_MS,
} from "./config.js";
import {
  createSessionRow,
  deleteSessionByTokenHash,
  deleteSessionsByAdminId,
  deleteExpiredSessions,
  getAdminById,
  getSessionByTokenHash,
  mapAdmin,
} from "./db.js";

const nowIso = () => new Date().toISOString();
const hashToken = (token) =>
  createHash("sha256").update(String(token)).digest("hex");

export function parseCookies(req) {
  const header = req.headers.cookie;
  const cookies = {};
  if (!header) return cookies;

  for (const part of header.split(";")) {
    const index = part.indexOf("=");
    if (index === -1) continue;
    const key = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    if (!key) continue;
    try {
      cookies[key] = decodeURIComponent(value);
    } catch {
      cookies[key] = value;
    }
  }
  return cookies;
}

function isSecureRequest(req) {
  return (
    req.secure ||
    String(req.headers["x-forwarded-proto"] || "")
      .split(",")
      .map((part) => part.trim())
      .includes("https")
  );
}

function cookieOptions(req, withAge = true) {
  return {
    httpOnly: true,
    sameSite: COOKIE_SAME_SITE,
    secure: isSecureRequest(req) || COOKIE_SAME_SITE === "none",
    path: "/",
    ...(withAge ? { maxAge: SESSION_TTL_MS } : {}),
  };
}

export function setSessionCookie(req, res, token) {
  res.cookie(SESSION_COOKIE, token, cookieOptions(req));
}

export function clearSessionCookie(req, res) {
  res.clearCookie(SESSION_COOKIE, cookieOptions(req, false));
}

export async function createSession(adminId, req) {
  const token = randomBytes(32).toString("base64url");
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS).toISOString();

  await createSessionRow({
    adminId,
    tokenHash: hashToken(token),
    expiresAt,
    userAgent: String(req.headers["user-agent"] || "").slice(0, 300),
  });

  return { token, expiresAt };
}

export async function getSessionFromRequest(req) {
  const token = parseCookies(req)[SESSION_COOKIE];
  if (!token) return null;

  const session = await getSessionByTokenHash(hashToken(token));
  if (!session) return null;

  const admin = await getAdminById(session.adminId);
  if (!admin) return null;

  return {
    token,
    sessionId: session.sessionId,
    admin: mapAdmin(admin),
  };
}

export async function revokeSessionByToken(token) {
  if (!token) return;
  await deleteSessionByTokenHash(token);
}

export async function revokeAllSessions(adminId) {
  await deleteSessionsByAdminId(adminId);
}

export async function requireAuth(req, res, next) {
  try {
    const session = await getSessionFromRequest(req);
    if (!session) {
      return res.status(401).json({
        error: "Your session has expired. Please sign in again.",
        code: "UNAUTHORIZED",
      });
    }
    req.admin = session.admin;
    req.sessionId = session.sessionId;
    req.sessionToken = session.token;
    next();
  } catch (error) {
    next(error);
  }
}

export async function cleanupExpiredSessions() {
  await deleteExpiredSessions();
}

// ---------------------------------------------------------------------------
// Small in-memory rate limiters. These are intentionally simple and reset when
// the process restarts. For multi-instance deployments, put a shared limiter
// (Redis/Upstash) in front of the login endpoint.
// ---------------------------------------------------------------------------

function createLimiter({ max, windowMs }) {
  const entries = new Map();

  const status = (key) => {
    const now = Date.now();
    const entry = entries.get(key);
    if (!entry || entry.resetAt <= now) {
      entries.delete(key);
      return { allowed: true, remaining: max, retryAfter: 0 };
    }
    return {
      allowed: entry.count < max,
      remaining: Math.max(0, max - entry.count),
      retryAfter: Math.ceil((entry.resetAt - now) / 1000),
    };
  };

  const hit = (key) => {
    const now = Date.now();
    const entry = entries.get(key);
    if (!entry || entry.resetAt <= now) {
      entries.delete(key);
      entries.set(key, { count: 1, resetAt: now + windowMs });
      return;
    }
    entry.count += 1;
  };

  const reset = (key) => entries.delete(key);

  const cleanup = () => {
    const now = Date.now();
    for (const [key, entry] of entries) {
      if (entry.resetAt <= now) entries.delete(key);
    }
  };

  return { status, hit, reset, cleanup };
}

const loginLimiter = createLimiter({ max: 8, windowMs: 15 * 60 * 1000 });
const contactLimiter = createLimiter({ max: 6, windowMs: 60 * 60 * 1000 });

export const loginLimit = {
  status: loginLimiter.status,
  recordFailure: loginLimiter.hit,
  reset: loginLimiter.reset,
};

export const contactLimit = {
  status: contactLimiter.status,
  hit: contactLimiter.hit,
};

const cleanupTimer = setInterval(() => {
  cleanupExpiredSessions();
  loginLimiter.cleanup();
  contactLimiter.cleanup();
}, 60 * 60 * 1000);
cleanupTimer.unref();
