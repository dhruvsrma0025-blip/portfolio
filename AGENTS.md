# AGENTS.md

Instructions for AI coding agents working on this repository.

## Project

Personal portfolio of **Dhruv Sharma** — digital marketer and AI web builder.
The repository now contains both:

- the public scrapbook-style portfolio, and
- a private admin panel that edits the same content through an Express API.

Stack: **React 19 + Vite + Tailwind CSS v4**, **Express 5**, **`node:sqlite`**,
scrypt auth and HTTP-only session cookies.

## Commands

```bash
npm install            # install dependencies
npm run dev            # Vite dev server (http://localhost:5173)
npm run dev:api        # Express API with watch mode (PORT, currently 8765)
npm run dev:all        # API + Vite together
npm run build          # production frontend build -> dist/
npm run preview        # preview the Vite production build
npm run preview:local  # WASM preview build -> preview/ (no native binaries)
npm run serve:local    # serve preview/ + API at http://localhost:8765
npm run start          # serve dist/ (or preview/) + API
```

If an Application Control policy blocks native esbuild/rolldown binaries, use
`preview:local` + `serve:local`. Stop the server before rebuilding `preview/`.
On this machine `npm run build` is expected to fail for that reason; the WASM
path is the supported local verification route.

## Architecture

```
Browser
  public /admin routes  -> React Router (src/App.jsx)
  /admin/*              -> RequireAuth -> AdminLayout -> pages
  /api/*                -> Express (server/app.js)
  /uploads/*            -> uploaded files (server/uploads)

Express
  auth middleware       -> server/auth.js
  validation            -> server/validation.js
  SQLite schema/queries -> server/db.js
  seed content          -> src/data/seed.js (shared with the client fallback)
  contact email         -> server/brevo.js
```

Key data flows:

1. The public `PortfolioProvider` fetches `GET /api/portfolio`, applies theme
   CSS variables and SEO metadata, and falls back to `src/data/portfolio.js` if
   the API is unavailable.
2. The API data layer lives in `server/db.js` and supports two backends:
   - **Supabase Postgres** when `SUPABASE_URL` + `SUPABASE_SERVICE_KEY` are set
     (SQL schema: `server/supabase/schema.sql`).
   - **Local SQLite** (`server/data/portfolio.db`) when they are not set.
   All data functions are async and dispatch to the configured backend.
3. Admin saves call the API, then `notifyPortfolioUpdated()` from
   `src/lib/sync.js`. This posts on a `BroadcastChannel` and dispatches a window
   event, so other tabs refresh. The public provider also refreshes on focus.
4. The contact form posts to `POST /api/messages`. The server validates and
   rate-limits the request, stores the message, and tries to send a Brevo
   notification. The message is kept even if email delivery fails.
5. Admin auth is a random session token stored hashed in the database (SQLite or
   Supabase Postgres) and sent as an `HttpOnly`, `SameSite=Lax` cookie. The API's
   `requireAuth` protects every `/api/admin/*` route.

## Important files

- `src/main.jsx` — imports `index.css`, `styles/portfolio.css` and
  `admin/admin.css`. All three must stay imported or the preview/admin styling
  disappears.
- `src/App.jsx` — public/admin router and protected route wiring.
- `src/pages/PortfolioPage.jsx` — public page composition + Lenis smooth scroll.
- `src/context/PortfolioContext.jsx` — public data, theme and SEO.
- `src/context/AuthContext.jsx` — session probe, login and logout.
- `src/lib/api.js` — fetch wrapper, upload helper, unauthorized event.
- `src/lib/sync.js` — cross-tab refresh notification.
- `src/data/seed.js` — canonical starter content used by the server seed.
- `src/data/portfolio.js` — public fallback data.
- `src/styles/portfolio.css` — public theme palettes, new section styling and
  local-preview utility fallbacks.
- `src/admin/admin.css` — all admin styling, namespaced with `adm-*`.
- `server/config.js` — loads `.env`, paths, limits.
- `server/db.js` — schema, first-run seed, queries, row mappers.
- `server/auth.js` — session creation/validation, cookies, rate limiting.
- `server/app.js` — routes, uploads, static serving, SPA fallback.
- `server/index.js` — HTTP server entry.
- `vite.config.js` — dev proxy target derived from `PORT` in `.env`.
- `tools/build-preview.mjs` — WASM preview build.
- `tools/preview-base.css` — Tailwind snapshot from the deployed site.

## Content and data rules

- The database is `server/data/portfolio.db`; uploads are `server/uploads/`.
  Both are gitignored. Do not commit them.
- The database is created and seeded on first server start. Changing
  `ADMIN_*` in `.env` after that does not change an existing admin account.
- To intentionally reset local content, stop the server and delete
  `server/data/portfolio.db*` (this also deletes messages and uploads
  references). Do not do this casually.
- Keep seed data and fallback data in sync when adding a new required field:
  update `src/data/seed.js`, the schema/mappers in `server/db.js`, validation in
  `server/validation.js`, and the relevant admin form.
- Many new public marketing settings are stored as flat key-value settings rows
  (for example `heroCtaLabel`, `navAboutLabel`, `tocIntro`, `skillsHeading`) and
  are not schema columns. Update the seed, `getSettings()`, `buildSettings()` and
  the relevant public/admin component together.
- Public content is never hard-coded in components. Use
  `usePortfolio()` and the API.
- Admin actions must be real: save to the API, show a toast/error, and refresh
  the public site. Do not add dummy buttons or local-only state that claims to
  persist.

## Styling rules

- Public theme tokens live in `@theme` in `src/index.css`:
  `--color-canvas`, `--color-ink`, `--color-accent`, `--color-paper`,
  `--font-display`, `--font-body`, `--font-marker`, `--font-pixel`.
- Admin theme is selected by `data-theme` on `<html>`; theme palettes are in
  `src/styles/portfolio.css`.
- Public custom classes (`.corkboard`, `.film-strip`, `.paper-note`, `.tape`,
  `.reveal`, `.ribbon`, `.star-sticker`, `.grain`, etc.) live in
  `src/index.css`.
- New public section styling lives in `src/styles/portfolio.css`; admin styling
  lives in `src/admin/admin.css` and must stay `adm-` namespaced.
- Keep the existing visual language on the public site: paper notes, tape, star
  stickers, film-strip borders, corkboard, marker headings.
- The admin panel should stay a premium light workspace with a dark editorial
  sidebar; do not leak `adm-*` styles into the public site.
- The WASM preview uses a precompiled Tailwind stylesheet. If a new utility
  class does not render in `preview:local`, add a small fallback in
  `src/styles/portfolio.css` (see the existing `inline-flex`, `w-14` and
  `disabled:*` fallbacks). A normal Vite build generates the utility itself.

## Auth and security invariants

- Never expose `BREVO_API_KEY`, `ADMIN_PASSWORD` or session tokens to the
  browser. Only `VITE_*` values are inlined by Vite; do not prefix secrets.
- Keep `HttpOnly`, `SameSite=Lax` cookies and the `Origin` check for
  state-changing requests.
- Keep `requireAuth` on every `/api/admin/*` route and `RequireAuth` around
  every admin page except login.
- Passwords must stay scrypt-hashed. Never log plaintext passwords or session
  tokens.
- Keep upload validation (5 MB limit, image MIME allow-list) and the contact
  honeypot/rate limits.
- When changing a password, revoke other sessions and issue a fresh one.
- Do not trigger the public contact POST during tests unless you intend to send
  a real Brevo email. Use the isolated test database/server described below.

## Verification

Before finishing a change:

```bash
node --check server/app.js       # and the other server/*.js files
npm run preview:local            # frontend compiles and bundles
```

Useful checks:

- `GET http://localhost:8765/api/health` returns `{ ok: true }`.
- `GET http://localhost:8765/api/portfolio` returns seeded content.
- Unauthenticated `GET /api/admin/stats` returns `401`.
- Login, CRUD, upload, settings round-trip, password change/revert and logout
  work against an isolated server.
- Public pages render at desktop and mobile widths; admin pages render at
  desktop and mobile widths.
- `server/data/portfolio.db` and `server/uploads/` remain clean of test data.

For isolated API tests, run with separate paths:

```powershell
$env:PORT='8799'
$env:DB_PATH='server/data/test-api.db'
$env:UPLOADS_DIR='server/uploads-test'
node server/index.js --preview
```

Remove the test database and uploads directory when finished.

## Known limitations

- Native Vite/esbuild/rolldown builds are blocked on this Windows machine by
  Application Control. Use the WASM preview path locally.
- The WASM preview does not scan source for new Tailwind utilities; add
  fallbacks as described above.
- The preview build is for local verification, not a substitute for a real
  production build on an unrestricted machine.
- `deployed-original/` is a frozen copy of the original hosted build. Do not
  edit it; it exists for visual comparison only.

## Blog admin + Blog Agent

- `/admin/blogs` — `src/admin/pages/BlogsAdmin.jsx` lists blogs; `/admin/blogs/new`
  and `/admin/blogs/:id` — `src/admin/pages/BlogEditor.jsx`. Sidebar "Blogs".
- `server/db.js` `blogs` table (SQLite) + `server/supabase/schema.sql`. Public
  `/api/portfolio` includes `blogs` (published, or scheduled-and-due); public
  `/blog` + `/blog/:slug` render admin blogs, falling back to `src/data/blogs.js`.
- All 25 fields + size/image/publish rules + pre-publish checklist come from the
  **Blog Agent Fields Guide**, implemented in `src/lib/blogRules.js` (shared
  server + client) and `src/lib/markdown.js` (safe markdown). Field names match.
- Admin CRUD API: `GET/POST /api/admin/blogs`, `GET/PUT/DELETE /api/admin/blogs/:id`.
  Images: `POST /api/admin/blogs/upload` (JPG/PNG/WEBP only; client compresses
  <300 KB; **only the image link is stored, never image data**; uploads in
  `server/uploads`, pasted `https://` links supported; alt text required;
  broken images show `public/img/blog-placeholder.svg`).
- Publishing: status `draft`/`scheduled`/`published`; **Facts Checked tick
  required to publish/schedule** (server-enforced); scheduled posts go live at
  their datetime; slug unique + locked after publishing; publish date + updated
  date automatic; reading time = words/200; canonical = own link; `noindex`
  (Hide from Google); author name automatic. `GET /sitemap.xml` is dynamic.
- **Blog Agent (AI)**: `bloger-agent/blogAgent.js`, routes `POST /api/admin/blogs/agent/outline|write|fill-seo|field|check`
  + `GET /api/admin/blogs/agent/status`, UI `bloger-agent/BlogAgentPanel.jsx`
  + `bloger-agent/useBlogAgent.js`. Embeds every guide rule (Part 5). Buttons:
  Generate Outline (approve first) → Write Full Blog, Fill SEO Fields,
  Regenerate per field, Check My Blog. **AI only suggests; always Draft; never
  publishes; never invents facts/experiences; internal links only to real
  published blogs; every number/fact -> Facts to Check (unchecked); nothing is
  written to the DB by agent endpoints.** Uses any OpenAI-compatible
  chat-completions endpoint via server-only env: `BLOG_AGENT_API_KEY`,
  `BLOG_AGENT_BASE_URL`, `BLOG_AGENT_MODEL`, `BLOG_AGENT_TIMEOUT_MS`. Without a
  key the agent is disabled and manual editing still works.
- **Standalone Auto Blog Agent**: `scripts/auto-blog.mjs` (Node built-ins) picks
  a fresh niche topic (Google Custom Search if working, else Google Trends +
  Google News RSS + fallback list), writes the Hinglish post with Groq, picks a
  permanent Pixabay `cdn.pixabay.com` cover with theme-based image queries that
  skips photos already used by existing cards (size-normalized URL keys), adds
  it to `src/data/blogs.json`, refreshes `public/sitemap.xml`, then commits and
  pushes (Vercel auto-deploys). Keys are local `.env` only: `GROQ_API_KEY`,
  `PIXABAY_API_KEY`, optional `GOOGLE_API_KEY` + `GOOGLE_CX` (Google closed
  Custom Search JSON API to new customers — 403 falls back to RSS).
  `.github/workflows/daily-blog.yml` runs it every Mon/Wed/Fri at 10:00 AM IST
  (`30 4 * * 1,3,5` UTC) via repository secrets and supports manual
  `workflow_dispatch` (topic + dry-run). After the commit it runs an optional
  `vercel deploy --prod` step when the `VERCEL_TOKEN` secret and
  `VERCEL_ORG_ID`/`VERCEL_PROJECT_ID` variables exist (otherwise it prints a
  skip message; connect the repo in Vercel Git settings as the alternative).
  Never publishes from admin AI buttons.
