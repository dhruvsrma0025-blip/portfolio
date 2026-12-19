import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import express from "express";
import multer from "multer";
import {
  ALLOWED_THEMES,
  CLIENT_ORIGINS,
  MAX_UPLOAD_BYTES,
  ROOT,
  SESSION_COOKIE,
  UPLOADS_DIR,
} from "./config.js";
import {
  createSession,
  clearSessionCookie,
  contactLimit,
  getSessionFromRequest,
  loginLimit,
  parseCookies,
  requireAuth,
  revokeAllSessions,
  revokeSessionByToken,
  setSessionCookie,
} from "./auth.js";
import {
  blogSlugExists,
  deleteBlog,
  deleteEducation,
  deleteMessage,
  deleteProject,
  deleteSkill,
  getAdmin,
  getAdminByEmail,
  getAdminWithHash,
  getBlog,
  getBlogs,
  getEducation,
  getEducationItem,
  getMessage,
  getMessages,
  getPortfolio,
  getProfile,
  getProject,
  getProjects,
  getPublishedBlogSlugs,
  getPublishedBlogs,
  getSettings,
  getSkill,
  getSkills,
  getSocialLinks,
  getStats,
  getUnreadMessageCount,
  mapAdmin,
  mapEducation,
  mapMessage,
  mapProject,
  mapSkill,
  mapSocialLink,
  markAllMessagesRead,
  markMessageRead,
  nextSortOrder,
  saveBlog,
  saveEducation,
  saveMessage,
  saveProfile,
  saveProject,
  saveSettings,
  saveSkill,
  updateAdminPassword,
  updateAdminProfile,
  updateBlog,
  updateEducation,
  updateProject,
  updateSkill,
} from "./db.js";
import {
  boolean,
  email,
  fail,
  HttpError,
  imagePath,
  integer,
  oneOf,
  parseId,
  stringArray,
  text,
  url,
  year,
} from "./validation.js";
import { hashPassword, passwordProblem, verifyPassword } from "./password.js";
import { isEmailConfigured, sendContactEmail } from "./brevo.js";

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: false, limit: "1mb" }));

const route = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

const nowIso = () => new Date().toISOString();
const allowedOrigins = new Set(CLIENT_ORIGINS);

app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()",
  );
  next();
});

// Cross-origin requests from the deployed Vercel frontend. The browser sends
// credentials (the session cookie), so the exact origin must be echoed back.
app.use("/api", (req, res, next) => {
  const origin = req.headers.origin;
  if (typeof origin === "string") {
    const host = req.get("host");
    const sameOrigin =
      origin === `http://${host}` || origin === `https://${host}`;
    if (allowedOrigins.has(origin) || sameOrigin) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Access-Control-Allow-Credentials", "true");
      res.setHeader("Vary", "Origin");
      res.setHeader(
        "Access-Control-Allow-Methods",
        "GET, POST, PUT, PATCH, DELETE, OPTIONS",
      );
      res.setHeader("Access-Control-Allow-Headers", "Content-Type");
      if (req.method === "OPTIONS") return res.status(204).end();
    }
  }
  next();
});

// Same-origin / allow-listed origin check for state-changing requests. This
// complements the session cookie (SameSite=None + Secure in production).
app.use("/api", (req, res, next) => {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  const origin = req.headers.origin;
  if (!origin) return next();
  if (origin === "null") {
    return res.status(403).json({ error: "Request origin is not allowed." });
  }
  const host = req.get("host");
  const sameOrigin =
    origin === `http://${host}` || origin === `https://${host}`;
  if (allowedOrigins.has(origin) || sameOrigin) return next();
  return res.status(403).json({ error: "Request origin is not allowed." });
});

// ---------------------------------------------------------------------------
// Uploads
// ---------------------------------------------------------------------------

const imageExtensions = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/avif": ".avif",
};

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => callback(null, UPLOADS_DIR),
  filename: (_req, file, callback) => {
    const extension =
      imageExtensions[file.mimetype] ||
      path.extname(file.originalname).toLowerCase();
    callback(
      null,
      `${Date.now()}-${crypto.randomBytes(8).toString("hex")}${extension}`,
    );
  },
});

const upload = multer({
  storage,
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (!imageExtensions[file.mimetype]) {
      const error = new HttpError(
        400,
        "Please upload a JPG, PNG, WebP, GIF or AVIF image.",
      );
      return callback(error);
    }
    callback(null, true);
  },
});

function deleteUploadedFile(fileUrl) {
  if (typeof fileUrl !== "string" || !fileUrl.startsWith("/uploads/")) return;
  const filename = path.basename(fileUrl);
  if (!filename || filename === "." || filename === "..") return;
  fs.promises.unlink(path.join(UPLOADS_DIR, filename)).catch(() => {});
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "portfolio-api", time: nowIso() });
});

app.get(
  "/api/portfolio",
  route(async (_req, res) => {
    res.json(await getPortfolio());
  }),
);

app.post(
  "/api/messages",
  route(async (req, res) => {
    const key = req.ip || "unknown";
    const limit = contactLimit.status(key);
    if (!limit.allowed) {
      res.setHeader("Retry-After", String(limit.retryAfter));
      return res.status(429).json({
        error: "Too many messages sent. Please try again later.",
      });
    }
    contactLimit.hit(key);

    const body = req.body || {};

    // Honeypot: bots fill hidden fields. Pretend everything is fine.
    if (text(body.website, "Website", { max: 200 })) {
      return res.status(201).json({ ok: true });
    }

    const name = text(body.name, "Name", { required: true, min: 2, max: 100 });
    const senderEmail = email(body.email, "Email");
    const subject =
      text(body.subject, "Subject", { max: 150 }) || "Portfolio enquiry";
    const message = text(body.message, "Message", {
      required: true,
      min: 5,
      max: 5000,
    });

    await saveMessage({ name, email: senderEmail, subject, message });

    // Save to the admin inbox first, then deliver a notification by email.
    // A Brevo failure never loses the message; it is reported to the caller
    // and logged so it can be fixed without another form submission.
    let delivered = false;
    let warning = "";
    if (isEmailConfigured()) {
      try {
        await sendContactEmail({
          name,
          email: senderEmail,
          subject,
          message,
        });
        delivered = true;
      } catch (emailError) {
        warning = emailError.message;
        console.error("[contact] Email delivery failed:", warning);
      }
    } else {
      warning = "BREVO_API_KEY is not configured; saved to inbox only.";
      console.warn(`[contact] ${warning}`);
    }

    res.status(201).json({
      ok: true,
      delivered,
      ...(warning ? { warning } : {}),
      message: "Thanks — your message has been sent.",
    });
  }),
);

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

app.post(
  "/api/auth/login",
  route(async (req, res) => {
    const body = req.body || {};
    const emailAddress = email(body.email, "Email");
    const password =
      typeof body.password === "string" ? body.password : "";

    if (!password) fail(400, "Password is required.");

    const limitKey = `${req.ip || "unknown"}:${emailAddress}`;
    const limit = loginLimit.status(limitKey);
    if (!limit.allowed) {
      res.setHeader("Retry-After", String(limit.retryAfter));
      return res.status(429).json({
        error: "Too many sign-in attempts. Please wait a few minutes and try again.",
      });
    }

    const adminRow = await getAdminByEmail(emailAddress);
    if (!adminRow || !verifyPassword(password, adminRow.password_hash)) {
      loginLimit.recordFailure(limitKey);
      return res.status(401).json({ error: "Invalid email or password." });
    }

    loginLimit.reset(limitKey);

    const oldToken = parseCookies(req)[SESSION_COOKIE];
    await revokeSessionByToken(oldToken);

    const { token } = await createSession(adminRow.id, req);
    setSessionCookie(req, res, token);

    res.json({ user: mapAdmin(adminRow) });
  }),
);

app.get(
  "/api/auth/me",
  route(async (req, res) => {
    const session = await getSessionFromRequest(req);
    if (!session) {
      return res.status(401).json({
        error: "Not signed in.",
        code: "UNAUTHORIZED",
      });
    }
    res.json({ user: session.admin });
  }),
);

app.post(
  "/api/auth/logout",
  route(async (req, res) => {
    const token = parseCookies(req)[SESSION_COOKIE];
    await revokeSessionByToken(token);
    clearSessionCookie(req, res);
    res.json({ ok: true });
  }),
);

// ---------------------------------------------------------------------------
// Admin API
// ---------------------------------------------------------------------------

app.use("/api/admin", requireAuth);

app.get(
  "/api/admin/bootstrap",
  route(async (_req, res) => {
    const portfolio = await getPortfolio();
    res.json({
      user: await getAdmin(),
      profile: portfolio.profile,
      socialLinks: portfolio.socialLinks,
      settings: portfolio.settings,
    });
  }),
);

app.get(
  "/api/admin/stats",
  route(async (_req, res) => {
    res.json(await getStats());
  }),
);

// --- Profile / about -------------------------------------------------------

function buildProfile(input, existing) {
  const source = input && typeof input === "object" ? input : {};
  const name =
    source.name !== undefined
      ? text(source.name, "Name", { required: true, max: 120 })
      : existing.name;
  const role =
    source.role !== undefined
      ? text(source.role, "Professional title", { required: true, max: 160 })
      : existing.role;
  const contactEmail =
    source.email !== undefined
      ? email(source.email, "Contact email")
      : existing.email;
  const phone =
    source.phone !== undefined
      ? text(source.phone, "Phone", { max: 40 })
      : existing.phone;
  const siteUrl =
    source.siteUrl !== undefined
      ? url(source.siteUrl, "Website URL")
      : existing.siteUrl;
  const intro =
    source.intro !== undefined
      ? text(source.intro, "Personal introduction", { max: 700 })
      : existing.intro;
  const aboutHeading =
    source.aboutHeading !== undefined
      ? text(source.aboutHeading, "About heading", { max: 80 })
      : existing.aboutHeading;
  const aboutText =
    source.aboutText !== undefined
      ? text(source.aboutText, "About text", { max: 4000 })
      : existing.aboutText;
  const aboutTags =
    source.aboutTags !== undefined
      ? stringArray(source.aboutTags, "About tags", {
          maxItems: 12,
          maxLength: 40,
        })
      : existing.aboutTags;
  const heroImage =
    source.heroImage !== undefined
      ? imagePath(source.heroImage, "Hero image")
      : existing.heroImage;
  const aboutImage =
    source.aboutImage !== undefined
      ? imagePath(source.aboutImage, "About image")
      : existing.aboutImage;

  return {
    name,
    role,
    email: contactEmail,
    phone,
    siteUrl,
    intro,
    aboutHeading,
    aboutText,
    aboutTags,
    heroImage,
    aboutImage,
  };
}

function buildSocialLinks(input) {
  if (!Array.isArray(input)) {
    fail(400, "Social links must be a list.");
  }
  if (input.length > 12) {
    fail(400, "You can add at most 12 social links.");
  }

  return input
    .filter(
      (item) =>
        item &&
        (String(item.platform || "").trim() ||
          String(item.label || "").trim() ||
          String(item.url || "").trim()),
    )
    .map((item, index) => {
      const platform = text(item.platform, `Social platform ${index + 1}`, {
        required: true,
        max: 40,
      });
      const label = text(item.label, `Social label ${index + 1}`, {
        required: true,
        max: 60,
      });
      const linkUrl = url(item.url, `Social URL ${index + 1}`, {
        required: true,
        allowMailto: true,
      });
      return { platform, label, url: linkUrl, sortOrder: index };
    });
}

app.put(
  "/api/admin/profile",
  route(async (req, res) => {
    const existing = await getProfile();
    const body = req.body || {};
    const profile = buildProfile(body.profile ?? body, existing);
    const socialLinks = Array.isArray(body.socialLinks)
      ? buildSocialLinks(body.socialLinks)
      : null;

    await saveProfile(profile, socialLinks);

    if (existing.aboutImage !== profile.aboutImage) {
      deleteUploadedFile(existing.aboutImage);
    }
    if (existing.heroImage !== profile.heroImage) {
      deleteUploadedFile(existing.heroImage);
    }

    const saved = await getProfile();
    const links = await getSocialLinks();
    res.json({ profile: saved, socialLinks: links });
  }),
);

// --- Website settings ------------------------------------------------------

function buildSettings(input, existing) {
  const source = input && typeof input === "object" ? input : {};
  const pick = (key, label, max, options = {}) =>
    source[key] !== undefined
      ? text(source[key], label, { max, ...options })
      : existing[key] ?? "";
  const pickImage = (key, label) =>
    source[key] !== undefined
      ? imagePath(source[key], label)
      : existing[key] ?? "";

  return {
    seoTitle:
      source.seoTitle !== undefined
        ? text(source.seoTitle, "SEO title", { required: true, max: 120 })
        : existing.seoTitle,
    seoDescription:
      source.seoDescription !== undefined
        ? text(source.seoDescription, "SEO description", { max: 320 })
        : existing.seoDescription,
    theme:
      source.theme !== undefined
        ? oneOf(source.theme, ALLOWED_THEMES, "Theme")
        : existing.theme,
    contactKicker:
      source.contactKicker !== undefined
        ? text(source.contactKicker, "Contact kicker", { max: 60 })
        : existing.contactKicker,
    contactHeading:
      source.contactHeading !== undefined
        ? text(source.contactHeading, "Contact heading", { max: 120 })
        : existing.contactHeading,
    contactText:
      source.contactText !== undefined
        ? text(source.contactText, "Contact text", { max: 1200 })
        : existing.contactText,
    footerText:
      source.footerText !== undefined
        ? text(source.footerText, "Footer text", { max: 200 })
        : existing.footerText,
    marqueeItems:
      source.marqueeItems !== undefined
        ? stringArray(source.marqueeItems, "Marquee items", {
            maxItems: 20,
            maxLength: 40,
          })
        : existing.marqueeItems,
    projectQuoteText:
      source.projectQuoteText !== undefined
        ? text(source.projectQuoteText, "Project quote", { max: 1200 })
        : existing.projectQuoteText,
    projectQuoteAuthor:
      source.projectQuoteAuthor !== undefined
        ? text(source.projectQuoteAuthor, "Project quote author", {
            max: 160,
          })
        : existing.projectQuoteAuthor,
    heroCtaLabel: pick("heroCtaLabel", "Hero button label", 60),
    aboutCtaLabel: pick("aboutCtaLabel", "About button label", 60),
    aboutStickerText: pick("aboutStickerText", "About sticker text", 120),
    aboutCaption: pick("aboutCaption", "About photo caption", 80),
    tocTitleTop: pick("tocTitleTop", "Contents title first line", 40, {
      required: true,
    }),
    tocTitleMiddle: pick("tocTitleMiddle", "Contents title middle line", 40, {
      required: true,
    }),
    tocTitleBottom: pick("tocTitleBottom", "Contents title last line", 40, {
      required: true,
    }),
    tocIntro: pick("tocIntro", "Table of contents intro", 500),
    navAboutLabel: pick("navAboutLabel", "About navigation label", 40, {
      required: true,
    }),
    navSkillsLabel: pick("navSkillsLabel", "Skills navigation label", 40, {
      required: true,
    }),
    navEducationLabel: pick(
      "navEducationLabel",
      "Education navigation label",
      40,
      { required: true },
    ),
    navProjectsLabel: pick("navProjectsLabel", "Projects navigation label", 40, {
      required: true,
    }),
    navBlogLabel: pick("navBlogLabel", "Blog navigation label", 40, {
      required: true,
    }),
    navContactLabel: pick("navContactLabel", "Contact navigation label", 40, {
      required: true,
    }),
    tocAboutLabel: pick("tocAboutLabel", "About contents label", 60, {
      required: true,
    }),
    tocSkillsLabel: pick("tocSkillsLabel", "Skills contents label", 60, {
      required: true,
    }),
    tocEducationLabel: pick(
      "tocEducationLabel",
      "Education contents label",
      60,
      { required: true },
    ),
    tocProjectsLabel: pick("tocProjectsLabel", "Projects contents label", 60, {
      required: true,
    }),
    tocContactLabel: pick("tocContactLabel", "Contact contents label", 60, {
      required: true,
    }),
    skillsKicker: pick("skillsKicker", "Skills kicker", 60),
    skillsHeading: pick("skillsHeading", "Skills heading", 80, {
      required: true,
    }),
    educationHeading: pick("educationHeading", "Education heading", 80, {
      required: true,
    }),
    projectsHeading: pick("projectsHeading", "Projects heading", 80, {
      required: true,
    }),
    contactRibbonText: pick("contactRibbonText", "Contact ribbon text", 60),
    skillsImage: pickImage("skillsImage", "Skills section image"),
    projectsImage: pickImage("projectsImage", "Projects quote image"),
    projectGalleryImages:
      source.projectGalleryImages !== undefined
        ? stringArray(source.projectGalleryImages, "Project gallery images", {
            maxItems: 8,
            maxLength: 1000,
          })
            .map((item) => imagePath(item, "Project gallery image"))
            .filter(Boolean)
        : existing.projectGalleryImages,
    contactSuccessDelivered: pick(
      "contactSuccessDelivered",
      "Delivered message confirmation",
      500,
    ),
    contactSuccessSaved: pick(
      "contactSuccessSaved",
      "Saved message confirmation",
      500,
    ),
  };
}

app.put(
  "/api/admin/settings",
  route(async (req, res) => {
    const body = req.body || {};
    const existingProfile = await getProfile();
    const existingSettings = await getSettings();
    const nextSettings = buildSettings(body.settings ?? body, existingSettings);
    const nextProfile =
      body.profile && typeof body.profile === "object"
        ? buildProfile(body.profile, existingProfile)
        : null;
    const nextSocials = Array.isArray(body.socialLinks)
      ? buildSocialLinks(body.socialLinks)
      : null;

    if (nextProfile) {
      await saveProfile(nextProfile, nextSocials);
      if (existingProfile.aboutImage !== nextProfile.aboutImage) {
        deleteUploadedFile(existingProfile.aboutImage);
      }
      if (existingProfile.heroImage !== nextProfile.heroImage) {
        deleteUploadedFile(existingProfile.heroImage);
      }
    } else if (nextSocials) {
      await saveProfile(existingProfile, nextSocials);
    }

    await saveSettings(nextSettings);

    const nextGallery = Array.isArray(nextSettings.projectGalleryImages)
      ? nextSettings.projectGalleryImages
      : [];
    const keptImages = new Set(
      [nextSettings.skillsImage, nextSettings.projectsImage, ...nextGallery].filter(Boolean),
    );
    const previousImages = new Set(
      [
        existingSettings.skillsImage,
        existingSettings.projectsImage,
        ...(Array.isArray(existingSettings.projectGalleryImages)
          ? existingSettings.projectGalleryImages
          : []),
      ].filter(Boolean),
    );
    for (const image of previousImages) {
      if (!keptImages.has(image)) {
        deleteUploadedFile(image);
      }
    }

    const savedSettings = await getSettings();
    const savedProfile = await getProfile();
    const savedSocials = await getSocialLinks();
    res.json({
      profile: savedProfile,
      socialLinks: savedSocials,
      settings: savedSettings,
    });
  }),
);

// --- Admin account ---------------------------------------------------------

app.put(
  "/api/admin/account",
  route(async (req, res) => {
    const body = req.body || {};
    const existing = await getAdmin();
    const name =
      body.name !== undefined
        ? text(body.name, "Name", { required: true, max: 120 })
        : existing.name;
    const emailAddress =
      body.email !== undefined ? email(body.email, "Email") : existing.email;
    const avatarUrl =
      body.avatarUrl !== undefined
        ? imagePath(body.avatarUrl, "Profile picture")
        : existing.avatarUrl;

    const user = await updateAdminProfile({ name, email: emailAddress, avatarUrl });

    if (existing.avatarUrl !== avatarUrl) {
      deleteUploadedFile(existing.avatarUrl);
    }

    res.json({ user });
  }),
);

app.put(
  "/api/admin/password",
  route(async (req, res) => {
    const body = req.body || {};
    const currentPassword =
      typeof body.currentPassword === "string" ? body.currentPassword : "";
    const newPassword =
      typeof body.newPassword === "string" ? body.newPassword : "";

    if (!currentPassword) fail(400, "Current password is required.");
    const problem = passwordProblem(newPassword);
    if (problem) fail(400, problem);

    const adminRow = await getAdminWithHash();
    if (!adminRow || !verifyPassword(currentPassword, adminRow.password_hash)) {
      fail(400, "Current password is incorrect.");
    }

    await updateAdminPassword({
      passwordHash: hashPassword(newPassword),
      passwordChangedAt: nowIso(),
    });

    await revokeAllSessions(adminRow.id);
    const { token } = await createSession(adminRow.id, req);
    setSessionCookie(req, res, token);

    const user = await getAdmin();
    res.json({
      user,
      message: "Password updated. Other sessions have been signed out.",
    });
  }),
);

// --- Skills ----------------------------------------------------------------

app.get(
  "/api/admin/skills",
  route(async (_req, res) => {
    res.json({ skills: await getSkills() });
  }),
);

app.post(
  "/api/admin/skills",
  route(async (req, res) => {
    const body = req.body || {};
    const name = text(body.name, "Skill name", { required: true, max: 100 });
    const category = text(body.category, "Category", {
      required: true,
      max: 60,
    });
    const level = integer(body.level, "Proficiency", { min: 0, max: 100 });
    const sortOrder =
      body.sortOrder !== undefined && body.sortOrder !== ""
        ? integer(body.sortOrder, "Sort order", { min: 0, max: 9999 })
        : await nextSortOrder("skills");

    const skill = await saveSkill({ name, category, level, sortOrder });

    res.status(201).json({ skill });
  }),
);

app.put(
  "/api/admin/skills/:id",
  route(async (req, res) => {
    const id = parseId(req.params.id, "Skill");
    const existing = await getSkill(id);
    if (!existing) fail(404, "Skill not found.");

    const body = req.body || {};
    const name =
      body.name !== undefined
        ? text(body.name, "Skill name", { required: true, max: 100 })
        : existing.name;
    const category =
      body.category !== undefined
        ? text(body.category, "Category", { required: true, max: 60 })
        : existing.category;
    const level =
      body.level !== undefined
        ? integer(body.level, "Proficiency", { min: 0, max: 100 })
        : existing.level;
    const sortOrder =
      body.sortOrder !== undefined && body.sortOrder !== ""
        ? integer(body.sortOrder, "Sort order", { min: 0, max: 9999 })
        : existing.sortOrder;

    const skill = await updateSkill(id, { name, category, level, sortOrder });

    res.json({ skill });
  }),
);

app.delete(
  "/api/admin/skills/:id",
  route(async (req, res) => {
    const id = parseId(req.params.id, "Skill");
    const existing = await getSkill(id);
    if (!existing) fail(404, "Skill not found.");
    await deleteSkill(id);
    res.json({ ok: true });
  }),
);

// --- Education -------------------------------------------------------------

async function educationPayload(body, existing = {}) {
  const institution =
    body.institution !== undefined
      ? text(body.institution, "Institution", { required: true, max: 160 })
      : existing.institution;
  const degree =
    body.degree !== undefined
      ? text(body.degree, "Degree or course", { required: true, max: 160 })
      : existing.degree;
  const startYear =
    body.startYear !== undefined
      ? year(body.startYear, "Start year")
      : existing.startYear || "";
  const endYear =
    body.endYear !== undefined
      ? year(body.endYear, "End year")
      : existing.endYear || "";
  const status =
    body.status !== undefined
      ? text(body.status, "Status", { required: true, max: 40 })
      : existing.status || "Completed";
  const description =
    body.description !== undefined
      ? text(body.description, "Description", { max: 3000 })
      : existing.description || "";
  const sortOrder =
    body.sortOrder !== undefined && body.sortOrder !== ""
      ? integer(body.sortOrder, "Sort order", { min: 0, max: 9999 })
      : existing.sortOrder ?? (await nextSortOrder("education"));

  if (startYear && endYear && Number(endYear) < Number(startYear)) {
    fail(400, "End year cannot be before the start year.");
  }

  return {
    institution,
    degree,
    startYear,
    endYear,
    status,
    description,
    sortOrder,
  };
}

app.get(
  "/api/admin/education",
  route(async (_req, res) => {
    res.json({ education: await getEducation() });
  }),
);

app.post(
  "/api/admin/education",
  route(async (req, res) => {
    const item = await educationPayload(req.body || {});
    const saved = await saveEducation(item);

    res.status(201).json({ education: saved });
  }),
);


app.put(
  "/api/admin/education/:id",
  route(async (req, res) => {
    const id = parseId(req.params.id, "Education record");
    const existing = await getEducationItem(id);
    if (!existing) fail(404, "Education record not found.");

    const item = await educationPayload(req.body || {}, existing);
    const saved = await updateEducation(id, item);

    res.json({ education: saved });
  }),
);


app.delete(
  "/api/admin/education/:id",
  route(async (req, res) => {
    const id = parseId(req.params.id, "Education record");
    const existing = await getEducationItem(id);
    if (!existing) fail(404, "Education record not found.");
    await deleteEducation(id);
    res.json({ ok: true });
  }),
);

// --- Projects --------------------------------------------------------------

async function projectPayload(body, existing = {}) {
  const title =
    body.title !== undefined
      ? text(body.title, "Project title", { required: true, max: 160 })
      : existing.title;
  const description =
    body.description !== undefined
      ? text(body.description, "Description", { max: 4000 })
      : existing.description || "";
  const image =
    body.image !== undefined
      ? imagePath(body.image, "Thumbnail image")
      : existing.image || "";
  const tag =
    body.tag !== undefined
      ? text(body.tag, "Tag", { max: 40 })
      : existing.tag || "";
  const technologies =
    body.technologies !== undefined
      ? stringArray(body.technologies, "Technologies", {
          maxItems: 20,
          maxLength: 40,
        })
      : existing.technologies || [];
  const githubUrl =
    body.githubUrl !== undefined
      ? url(body.githubUrl, "GitHub URL")
      : existing.githubUrl || "";
  const liveUrl =
    body.liveUrl !== undefined
      ? url(body.liveUrl, "Live demo URL")
      : existing.liveUrl || "";
  const featured =
    body.featured !== undefined
      ? boolean(body.featured)
      : Boolean(existing.featured);
  const sortOrder =
    body.sortOrder !== undefined && body.sortOrder !== ""
      ? integer(body.sortOrder, "Sort order", { min: 0, max: 9999 })
      : existing.sortOrder ?? (await nextSortOrder("projects"));

  return {
    title,
    description,
    image,
    tag,
    technologies,
    githubUrl,
    liveUrl,
    featured,
    sortOrder,
  };
}

app.get(
  "/api/admin/projects",
  route(async (_req, res) => {
    res.json({ projects: await getProjects() });
  }),
);

app.post(
  "/api/admin/projects",
  route(async (req, res) => {
    const project = await projectPayload(req.body || {});
    const saved = await saveProject(project);

    res.status(201).json({ project: saved });
  }),
);

app.put(
  "/api/admin/projects/:id",
  route(async (req, res) => {
    const id = parseId(req.params.id, "Project");
    const existing = await getProject(id);
    if (!existing) fail(404, "Project not found.");

    const project = await projectPayload(req.body || {}, existing);
    const saved = await updateProject(id, project);

    if (existing.image !== project.image) {
      deleteUploadedFile(existing.image);
    }

    res.json({ project: saved });
  }),
);

app.delete(
  "/api/admin/projects/:id",
  route(async (req, res) => {
    const id = parseId(req.params.id, "Project");
    const existing = await getProject(id);
    if (!existing) fail(404, "Project not found.");
    await deleteProject(id);
    deleteUploadedFile(existing.image);
    res.json({ ok: true });
  }),
);

// --- Blogs ------------------------------------------------------------------

const BLOG_LANGUAGE_VALUES = ["English", "Hindi", "Hinglish"];
const BLOG_STATUS_VALUES = ["draft", "scheduled", "published"];
const BLOG_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const BLOG_IMAGE_MIME = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

function normalizeFactsToCheck(value) {
  if (!Array.isArray(value)) return [];
  const out = [];
  for (const item of value) {
    if (typeof item === "string") {
      const text = item.trim();
      if (text) out.push({ text: text.slice(0, 400), checked: false });
      continue;
    }
    if (item && typeof item === "object") {
      const text = String(item.text || "").trim();
      if (text) out.push({ text: text.slice(0, 400), checked: Boolean(item.checked) });
    }
  }
  return out.slice(0, 60);
}

function normalizeFaqs(value) {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => ({
      question: String(item?.question || "").trim().slice(0, 300),
      answer: String(item?.answer || "").trim().slice(0, 1500),
    }))
    .filter((item) => item.question && item.answer)
    .slice(0, 5);
}

function normalizeInternalLinks(value) {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => ({
      label: String(item?.label || "").trim().slice(0, 120),
      href: String(item?.href || "").trim().slice(0, 300),
    }))
    .filter((item) => item.href.startsWith("/blog/"))
    .slice(0, 3);
}

function normalizeScheduledAt(value) {
  const raw = String(value || "").trim();
  if (!raw) return "";
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) fail(400, "Scheduled date/time is not valid.");
  return date.toISOString();
}

async function blogPayload(body, existing = {}) {
  const source = body && typeof body === "object" ? body : {};

  const title =
    source.title !== undefined
      ? text(source.title, "Title", { required: true, max: 200 })
      : existing.title;
  if (title === undefined) fail(400, "Title is required.");

  let slug =
    source.slug !== undefined
      ? String(source.slug || "").trim().toLowerCase()
      : existing.slug;
  if (slug === undefined) slug = "";
  if (!slug) fail(400, "Slug is required.");
  if (!BLOG_SLUG_PATTERN.test(slug)) {
    fail(400, "Slug may contain only small letters, numbers and hyphens (no spaces or capitals).");
  }

  const status =
    source.status !== undefined
      ? oneOf(source.status, BLOG_STATUS_VALUES, "Status")
      : existing.status || "draft";
  const factsChecked =
    source.factsChecked !== undefined ? boolean(source.factsChecked) : Boolean(existing.factsChecked);
  const noindex =
    source.noindex !== undefined ? boolean(source.noindex) : Boolean(existing.noindex);

  // Field 20: the Publish button stays locked until Facts Checked is ticked.
  if ((status === "published" || status === "scheduled") && !factsChecked) {
    fail(400, "Tick “Facts Checked” before publishing or scheduling.");
  }

  const scheduledAt =
    source.scheduledAt !== undefined ? normalizeScheduledAt(source.scheduledAt) : existing.scheduledAt || "";
  if (status === "scheduled" && !scheduledAt) {
    fail(400, "Scheduled blogs need a publish date and time.");
  }

  // Field 6: never change the slug after publishing, otherwise old links break.
  const wasPublished = Boolean(existing.publishedAt) || existing.status === "published";
  if (existing.slug && wasPublished && slug !== existing.slug) {
    fail(400, "Slug cannot be changed after publishing. Create a redirect instead.");
  }

  const payload = {
    title,
    slug,
    metaTitle:
      source.metaTitle !== undefined ? text(source.metaTitle, "Meta title", { max: 120 }) : existing.metaTitle ?? "",
    metaDescription:
      source.metaDescription !== undefined
        ? text(source.metaDescription, "Meta description", { max: 320 })
        : existing.metaDescription ?? "",
    excerpt:
      source.excerpt !== undefined ? text(source.excerpt, "Excerpt", { max: 400 }) : existing.excerpt ?? "",
    content:
      source.content !== undefined ? text(source.content, "Content", { max: 200000 }) : existing.content ?? "",
    // Field 12/4: only an image link is stored, never image data.
    coverImage:
      source.coverImage !== undefined ? imagePath(source.coverImage, "Cover image") : existing.coverImage ?? "",
    imageAlt:
      source.imageAlt !== undefined ? text(source.imageAlt, "Image alt text", { max: 300 }) : existing.imageAlt ?? "",
    category:
      source.category !== undefined ? text(source.category, "Category", { max: 60 }) : existing.category ?? "",
    tags:
      source.tags !== undefined
        ? stringArray(source.tags, "Tags", { maxItems: 6, maxLength: 60 }).map((tag) => tag.toLowerCase())
        : existing.tags ?? [],
    focusKeyword:
      source.focusKeyword !== undefined
        ? text(source.focusKeyword, "Focus keyword", { max: 120 })
        : existing.focusKeyword ?? "",
    experienceNotes:
      source.experienceNotes !== undefined
        ? stringArray(source.experienceNotes, "Experience notes", { maxItems: 5, maxLength: 400 })
        : existing.experienceNotes ?? [],
    targetReader:
      source.targetReader !== undefined ? text(source.targetReader, "Target reader", { max: 400 }) : existing.targetReader ?? "",
    language:
      source.language !== undefined ? oneOf(source.language, BLOG_LANGUAGE_VALUES, "Language") : existing.language || "English",
    faqs: source.faqs !== undefined ? normalizeFaqs(source.faqs) : existing.faqs ?? [],
    internalLinks:
      source.internalLinks !== undefined ? normalizeInternalLinks(source.internalLinks) : existing.internalLinks ?? [],
    factsToCheck:
      source.factsToCheck !== undefined ? normalizeFactsToCheck(source.factsToCheck) : existing.factsToCheck ?? [],
    status,
    scheduledAt,
    factsChecked,
    noindex,
    authorName:
      source.authorName !== undefined ? text(source.authorName, "Author name", { max: 120 }) : existing.authorName ?? "",
  };

  return payload;
}

// Blog Agent (AI) — routes registered before /:id so "agent" is not an id.
// ---------------------------------------------------------------------------

app.get(
  "/api/admin/blogs/agent/status",
  route(async (_req, res) => {
    const { blogAgentStatus } = await import("../bloger-agent/blogAgent.js");
    res.json(blogAgentStatus());
  }),
);

function agentPublishedSlugs() {
  return getPublishedBlogSlugs().catch(() => []);
}

app.post(
  "/api/admin/blogs/agent/outline",
  route(async (req, res) => {
    const { agentOutline, agentContext } = await import("../bloger-agent/blogAgent.js");
    const ctx = agentContext(req.body || {}, await agentPublishedSlugs());
    res.json(await agentOutline(ctx));
  }),
);

app.post(
  "/api/admin/blogs/agent/write",
  route(async (req, res) => {
    const { agentWriteFullBlog, agentContext } = await import("../bloger-agent/blogAgent.js");
    const ctx = agentContext(req.body || {}, await agentPublishedSlugs());
    res.json(await agentWriteFullBlog(ctx));
  }),
);

app.post(
  "/api/admin/blogs/agent/fill-seo",
  route(async (req, res) => {
    const { agentFillSeo, agentContext } = await import("../bloger-agent/blogAgent.js");
    const ctx = agentContext(req.body || {}, await agentPublishedSlugs());
    res.json(await agentFillSeo(ctx));
  }),
);

app.post(
  "/api/admin/blogs/agent/field",
  route(async (req, res) => {
    const { agentRegenerateField, agentContext } = await import("../bloger-agent/blogAgent.js");
    const body = req.body || {};
    const field = text(body.field, "Field", { required: true, max: 60 });
    const ctx = agentContext(body, await agentPublishedSlugs());
    res.json(await agentRegenerateField(ctx, field));
  }),
);

app.post(
  "/api/admin/blogs/agent/check",
  route(async (req, res) => {
    const { agentCheckMyBlog, agentContext } = await import("../bloger-agent/blogAgent.js");
    const ctx = agentContext(req.body || {}, await agentPublishedSlugs());
    res.json(await agentCheckMyBlog(ctx));
  }),
);

// Pixabay image search (server-only key; only image links are returned/saved).
app.get(
  "/api/admin/blogs/images/search",
  route(async (req, res) => {
    const { searchPixabayImages } = await import("./pixabay.js");
    const q = text(req.query.q, "Query", { required: true, max: 100 });
    const result = await searchPixabayImages(q, {
      page: Number(req.query.page) || 1,
      perPage: Number(req.query.perPage) || 12,
      imageType: String(req.query.imageType || "photo"),
      orientation: String(req.query.orientation || ""),
    });
    res.json(result);
  }),
);

// Blog image upload — only JPG, PNG or WEBP; only the link is saved.
const blogImageUpload = multer({
  storage,
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (!BLOG_IMAGE_MIME[file.mimetype]) {
      return callback(new HttpError(400, "Please upload a JPG, PNG or WEBP image."));
    }
    callback(null, true);
  },
});

app.post(
  "/api/admin/blogs/upload",
  (req, res, next) => {
    blogImageUpload.single("image")(req, res, (error) => {
      if (error) return next(error);
      if (!req.file) return res.status(400).json({ error: "Choose an image to upload." });
      // Remap extension to the allowed set (only the link is saved).
      res.status(201).json({
        url: `/uploads/${req.file.filename}`,
        filename: req.file.filename,
        size: req.file.size,
      });
    });
  },
);

// --- Blog CRUD ---------------------------------------------------------------

app.get(
  "/api/admin/blogs",
  route(async (_req, res) => {
    res.json({ blogs: await getBlogs() });
  }),
);

app.post(
  "/api/admin/blogs",
  route(async (req, res) => {
    const body = req.body || {};
    // Slug uniqueness (field 6: two blogs can't share a slug).
    const payload = await blogPayload(body);
    if (await blogSlugExists(payload.slug)) {
      fail(409, "Another blog already uses this slug.");
    }
    // Field 22: author name is automatic (falls back to the admin name).
    if (!payload.authorName) {
      const admin = await getAdmin();
      payload.authorName = admin?.name || "";
    }
    const now = nowIso();
    const created = await saveBlog({
      ...payload,
      createdAt: now,
      // Field 23: publish date is automatic.
      publishedAt: payload.status === "published" ? now : "",
    });
    // saveBlog accepts createdAt only via insert; ensure values.
    res.status(201).json({ blog: await getBlog(created.id) });
  }),
);

app.get(
  "/api/admin/blogs/:id",
  route(async (req, res) => {
    const id = parseId(req.params.id, "Blog");
    const blog = await getBlog(id);
    if (!blog) fail(404, "Blog not found.");
    res.json({ blog });
  }),
);

app.put(
  "/api/admin/blogs/:id",
  route(async (req, res) => {
    const id = parseId(req.params.id, "Blog");
    const existing = await getBlog(id);
    if (!existing) fail(404, "Blog not found.");

    const payload = await blogPayload(req.body || {}, existing);
    if (await blogSlugExists(payload.slug, id)) {
      fail(409, "Another blog already uses this slug.");
    }
    if (!payload.authorName) payload.authorName = existing.authorName;

    const patch = { ...payload };
    // Field 23: publish date set once on first publish; updated date on every edit.
    if (payload.status === "published" && !existing.publishedAt) {
      patch.publishedAt = nowIso();
    }
    // Removing a replaced uploaded cover image from disk (only our own files).
    const updated = await updateBlog(id, patch);
    if (existing.coverImage !== payload.coverImage) {
      deleteUploadedFile(existing.coverImage);
    }
    res.json({ blog: updated });
  }),
);

app.delete(
  "/api/admin/blogs/:id",
  route(async (req, res) => {
    const id = parseId(req.params.id, "Blog");
    const existing = await getBlog(id);
    if (!existing) fail(404, "Blog not found.");
    await deleteBlog(id);
    deleteUploadedFile(existing.coverImage);
    res.json({ ok: true });
  }),
);

// --- Sitemap (public; dynamic so new blogs appear automatically) -------------

function xmlEscape(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

app.get(
  "/sitemap.xml",
  route(async (req, res) => {
    const profile = await getProfile();
    const base =
      (profile?.siteUrl || "").replace(/\/+$/, "") ||
      `${req.protocol}://${req.get("host")}`;
    const posts = await getPublishedBlogs();
    const urls = [
      { loc: `${base}/`, changefreq: "weekly", priority: "1.0" },
      { loc: `${base}/blog`, changefreq: "weekly", priority: "0.7" },
      ...posts
        .filter((post) => !post.noindex)
        .map((post) => ({
          loc: `${base}/blog/${post.slug}`,
          lastmod: (post.updatedAt || post.publishedAt || "").slice(0, 10) || undefined,
          changefreq: "monthly",
          priority: "0.6",
        })),
    ];
    const body = urls
      .map(
        (u) =>
          `  <url>\n    <loc>${xmlEscape(u.loc)}</loc>` +
          (u.lastmod ? `\n    <lastmod>${xmlEscape(u.lastmod)}</lastmod>` : "") +
          `\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`,
      )
      .join("\n");
    res
      .type("application/xml")
      .send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`);
  }),
);

// --- Messages --------------------------------------------------------------

app.get(
  "/api/admin/messages",
  route(async (req, res) => {
    const filter = ["all", "unread", "read"].includes(req.query.filter)
      ? req.query.filter
      : "all";
    const search =
      typeof req.query.search === "string" ? req.query.search.slice(0, 120) : "";
    res.json(await getMessages({ filter, search }));
  }),
);

app.patch(
  "/api/admin/messages/:id",
  route(async (req, res) => {
    const id = parseId(req.params.id, "Message");
    const existing = await getMessage(id);
    if (!existing) fail(404, "Message not found.");
    if (req.body?.isRead === undefined) {
      fail(400, "isRead is required.");
    }
    const message = await markMessageRead(id, Boolean(req.body.isRead));
    const unread = await getUnreadMessageCount();
    res.json({ message, unread });
  }),
);

app.delete(
  "/api/admin/messages/:id",
  route(async (req, res) => {
    const id = parseId(req.params.id, "Message");
    const existing = await getMessage(id);
    if (!existing) fail(404, "Message not found.");
    await deleteMessage(id);
    const unread = await getUnreadMessageCount();
    res.json({ ok: true, unread });
  }),
);

app.post(
  "/api/admin/messages/read-all",
  route(async (_req, res) => {
    const result = await markAllMessagesRead();
    res.json(result);
  }),
);

// --- Uploads ---------------------------------------------------------------

app.post(
  "/api/admin/upload",
  (req, res, next) => {
    upload.single("image")(req, res, (error) => {
      if (error) return next(error);
      if (!req.file) {
        return res.status(400).json({ error: "Choose an image to upload." });
      }
      res.status(201).json({
        url: `/uploads/${req.file.filename}`,
        filename: req.file.filename,
        size: req.file.size,
      });
    });
  },
);

// ---------------------------------------------------------------------------
// API 404
// ---------------------------------------------------------------------------

app.use("/api", (_req, res) => {
  res.status(404).json({ error: "API endpoint not found." });
});

// ---------------------------------------------------------------------------
// Static frontend (production build or local WASM preview)
// ---------------------------------------------------------------------------

const requestedPreview = process.argv.includes("--preview");
let staticDir = null;
if (process.env.STATIC_DIR) {
  staticDir = path.resolve(ROOT, process.env.STATIC_DIR);
} else if (requestedPreview) {
  staticDir = path.join(ROOT, "preview");
} else if (fs.existsSync(path.join(ROOT, "dist"))) {
  staticDir = path.join(ROOT, "dist");
} else if (fs.existsSync(path.join(ROOT, "preview"))) {
  staticDir = path.join(ROOT, "preview");
}

app.use(
  "/uploads",
  express.static(UPLOADS_DIR, {
    maxAge: "7d",
    immutable: true,
    fallthrough: true,
  }),
);

if (staticDir && fs.existsSync(staticDir)) {
  app.use(
    express.static(staticDir, {
      index: false,
      maxAge: "1h",
    }),
  );

  app.use((req, res, next) => {
    if (req.method !== "GET" && req.method !== "HEAD") return next();
    if (req.path.startsWith("/api/") || req.path.startsWith("/uploads/")) {
      return next();
    }
    if (!req.accepts("html")) return next();
    res.setHeader("Cache-Control", "no-store");
    res.sendFile(path.join(staticDir, "index.html"));
  });
} else {
  app.get("/", (_req, res) => {
    res.json({
      ok: true,
      message:
        "Portfolio API is running. Run `npm run build` (or `npm run preview:local`) to serve the frontend.",
    });
  });
}

app.use((_req, res) => {
  res.status(404).type("text").send("Not found");
});

// ---------------------------------------------------------------------------
// Error handling
// ---------------------------------------------------------------------------

app.use((error, _req, res, _next) => {
  if (res.headersSent) return;

  if (error instanceof HttpError) {
    return res.status(error.status).json({ error: error.message });
  }

  if (error instanceof multer.MulterError) {
    if (error.code === "LIMIT_FILE_SIZE") {
      return res
        .status(400)
        .json({ error: "Image is too large. The maximum size is 5 MB." });
    }
    return res.status(400).json({ error: error.message });
  }

  console.error("[server] Unhandled error:", error);
  res.status(500).json({
    error: "Something went wrong on the server. Please try again.",
  });
});

export { app, staticDir };

