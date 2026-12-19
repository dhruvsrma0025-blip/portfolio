# Dhruv Sharma — Portfolio + Admin Panel

A complete personal portfolio with a private admin studio. The public site keeps
the original scrapbook / film-strip design; the admin panel is a modern light
workspace with a dark editorial sidebar.

- **Public site:** React 19 + Vite + Tailwind CSS v4
- **Admin panel:** protected React routes at `/admin`
- **API:** Express 5 with `node:sqlite` (no native database dependency)
- **Auth:** scrypt password hashing, HTTP-only session cookies, rate limiting
- **Uploads:** real image files served from `/uploads`
- **Email:** contact notifications through Brevo (server-only API key)

**Live site:** https://portfolio-website-9fa.app.orvisai.com

## Features

### Public portfolio

- Hero, table of contents, about, skills, education, projects and contact
  sections.
- Content is loaded from `GET /api/portfolio`, so admin edits appear on the
  public site immediately after saving.
- Contact form saves every message to the admin inbox and optionally sends a
  Brevo notification email.
- Theme switching (Crimson Paper, Ink & Gold, Forest Ink, Ocean Press, Plum
  Studio, Mono Print) driven by admin settings.
- SEO title, description and social metadata update from the database.
- Fully responsive down to small phones.

### Admin panel

- **Dashboard** — project, skill, education and message counts, 7-day message
  chart, skill-mix donut, recent messages and recent projects.
- **About** — name, role, contact details, intro, about text, tags, portrait
  images and social links.
- **Skills** — add, edit, delete, category filters, proficiency levels and sort
  order.
- **Education** — add, edit, delete records with institution, degree, years,
  status and description.
- **Projects** — add, edit, delete, thumbnail upload, technologies, GitHub/live
  URLs, featured flag and preview modal.
- **Contact Messages** — search, filter read/unread, open, mark read, reply via
  `mailto:`, delete and mark all read.
- **Site Content** — navigation labels, table-of-contents content, section
  headings, hero/about buttons, About captions, decorative images, gallery
  images and contact confirmations.
- **Settings** — admin profile/avatar, website copy, social links, SEO, theme,
  and password change.
- **Logout** — confirmation dialog, secure server-side session revocation and
  redirect to the login screen.

## Requirements

- **Node.js 22.5 or newer** — the API uses the built-in `node:sqlite` module.
  Node 24 LTS is recommended.
- npm 10 or newer.

## Quick start (development)

```bash
npm install
```

Create `.env` from the example and fill in the admin credentials:

```bash
copy .env.example .env        # Windows
# cp .env.example .env        # macOS / Linux
```

At minimum, set:

```dotenv
PORT=8765
ADMIN_NAME=Your Name
ADMIN_EMAIL=you@example.com
ADMIN_PASSWORD=a-long-password-with-letters-and-numbers
```

Then start the API and Vite together:

```bash
npm run dev:all
```

- Public site: http://localhost:5173
- Admin login: http://localhost:5173/admin/login
- API health: http://localhost:8765/api/health

Or run them in separate terminals:

```bash
npm run dev:api     # Express API on PORT (8765)
npm run dev         # Vite on 5173, proxies /api and /uploads to PORT
```

The first API start creates `server/data/portfolio.db`, seeds it from
`src/data/seed.js`, and creates the admin account from `ADMIN_*` in `.env`.
Changing `ADMIN_PASSWORD` later does **not** change an existing account — use
**Admin → Settings → Security** to change the password.

## Local production preview

A normal production build is:

```bash
npm run build
npm run start
```

`npm run start` serves `dist/` when it exists (otherwise `preview/`) and the API
from the same Express server.

### If native binaries are blocked

Some Windows machines have an Application Control policy that blocks the native
`esbuild` / `rolldown` binaries. On those machines `npm run dev` and
`npm run build` fail. Use the WASM preview path instead:

```bash
npm run preview:local
npm run serve:local
```

Then open http://localhost:8765. Stop the server before rebuilding `preview/`.

`preview:local` uses `esbuild-wasm` and the Tailwind stylesheet compiled from
the deployed site (`tools/preview-base.css`). Utilities added after that
snapshot are supplemented in `src/styles/portfolio.css`; a normal Vite build
generates them automatically.

## Scripts

| Command                 | Description                                              |
| ----------------------- | -------------------------------------------------------- |
| `npm run dev`           | Vite dev server at http://localhost:5173                 |
| `npm run dev:api`       | Express API with watch mode on `PORT`                    |
| `npm run dev:all`       | API + Vite together                                      |
| `npm run build`         | Production frontend build into `dist/`                   |
| `npm run preview`       | Preview the Vite production build                        |
| `npm run preview:local` | WASM preview build into `preview/` (no native binaries)  |
| `npm run serve:local`   | Serve `preview/` + API at http://localhost:8765          |
| `npm run start`         | Serve `dist/` (or `preview/`) + API in production mode   |
| `npm run blog:agent`    | Auto blog (3x/week): topic → Groq → Pixabay → `blogs.json` → commit/push |

## Auto Blog Agent (3x/week: Mon, Wed, Fri at 10:00 AM IST)

`scripts/auto-blog.mjs` publishes one fresh Hinglish blog post per run:

1. Finds a new topic from **Google Custom Search API** (niche: AI tools,
   technology and student career tips for India). If Google keys are empty it
   falls back to Google Trends / Google News RSS, then a built-in topic list.
2. Asks **Groq** for a JSON post: `title`, `tag`, `description` (two lines),
   `slug`, `content` (Markdown, written in Roman-script Hinglish).
3. Fetches a relevant cover image from **Pixabay** and stores a permanent
   `cdn.pixabay.com` URL. It skips any photo already used as a cover on another
   card (matching Pixabay photos regardless of size suffix), so every blog card
   gets a distinct image.
4. Adds the post to `src/data/blogs.json` (fields: `title`, `tag`,
   `description`, `image`, `date`, `slug`, `content`) and refreshes
   `public/sitemap.xml`.
5. Runs `git add`, `git commit` and `git push`, so Vercel auto-deploys.

Existing titles/slugs are checked before and after generation, so the agent
does not repeat old posts. The public `/blog` and `/blog/:slug` pages render
cards from `src/data/blogs.json`. The older cards (Snake Game and Vishwas
Sanitary Website) are in that JSON too.

### 1. Add the keys to `.env`

Copy `.env.example` to `.env` if you do not have one, then fill in:

```dotenv
GROQ_API_KEY=your-groq-api-key
PIXABAY_API_KEY=your-pixabay-api-key

# Optional topic discovery (Google Trends + Google News RSS fallback if blank)
GOOGLE_API_KEY=your-google-api-key
GOOGLE_CX=your-programmable-search-engine-id

# Optional
GROQ_MODEL=openai/gpt-oss-120b
VITE_SITE_URL=https://portfolio-website-9fa.app.orvisai.com
```

Where to get them:

- **Groq:** <https://console.groq.com/keys> — change `GROQ_MODEL` if you want
  another Groq model.
- **Pixabay:** <https://pixabay.com/api/docs/>.
- **Google Custom Search (optional):** enable **Custom Search API** in Google
  Cloud and create an API key. Then create a Programmable Search Engine (entire
  web) at <https://programmablesearchengine.google.com/> and copy its ID (`cx`).
  Google has closed the Custom Search JSON API to new customers (existing
  customers can use it until 1 January 2027), so a new key may return `403
  Permission denied`. The agent logs the error and automatically uses Google
  Trends + Google News RSS instead — no Google keys are required.
- If `GROQ_API_KEY` is empty, `BLOG_AGENT_API_KEY` is used as a fallback
  (`BLOG_AGENT_BASE_URL` / `BLOG_AGENT_MODEL` are also fallbacks). Never prefix
  any of these keys with `VITE_`.

`.env` is already listed in `.gitignore`. Commit only `.env.example`.

### 2. Run locally

```bash
npm run blog:agent                         # generate, save, commit + push
npm run blog:agent -- --dry-run            # generate and print only (no writes)
npm run blog:agent -- --no-git             # write files, skip commit/push
npm run blog:agent -- --topic "AI tools for Indian students"
npm run blog:agent -- --model openai/gpt-oss-120b
```

Notes:

- `--dry-run` still calls Groq/Pixabay/Google, but changes no files.
- Without a `.git` folder or remote, the script writes `blogs.json` and
  `sitemap.xml`, then skips the commit/push with a clear warning.
- With a git repo on a branch that tracks `origin`, it commits only the blog
  files and pushes the current branch. Vercel then deploys the new commit.

### 3. Run 3 times a week on GitHub Actions

The workflow is `.github/workflows/daily-blog.yml`:

- Runs every **Monday, Wednesday and Friday at 10:00 AM IST**
  (`30 4 * * 1,3,5` UTC).
- Can be started manually from **Actions → Auto Blog (Mon, Wed, Fri) → Run
  workflow** (optional topic and a dry-run checkbox).
- Uses Node 22 and needs no `npm install` (the agent uses Node built-ins).
- GitHub can start scheduled runs a few minutes late (usually under 10
  minutes); once the workflow pushes the commit, Vercel auto-deploys it, so the
  new post is live shortly after 10:00 AM IST.

Setup:

1. Push this project to GitHub (default branch `main`).
2. In the repo, open **Settings → Secrets and variables → Actions** and add
   repository secrets:
   - `GROQ_API_KEY`
   - `PIXABAY_API_KEY`
   - `GOOGLE_API_KEY`
   - `GOOGLE_CX`
3. Optional repository **variables**: `GROQ_MODEL`, `VITE_SITE_URL`,
   `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`.
4. Optional repository **secret** `BLOG_PUSH_TOKEN`: a fine-grained PAT with
   `contents: write`. Use it if branch protection blocks the default
   `GITHUB_TOKEN` or if Vercel does not receive push events from the Actions
   bot. The workflow automatically prefers it when present.
5. Deploying to Vercel after each run (choose one):
   - **Vercel Git integration (recommended):** in Vercel → project `portfolio`
     → **Settings → Git**, connect `dhruvsrma0025-blip/portfolio`. Every push
     then deploys automatically (this project is not Git-connected yet).
   - **Or via the workflow:** create a token at
     <https://vercel.com/account/tokens>, add it as the repository secret
     `VERCEL_TOKEN`, and add repository variables `VERCEL_ORG_ID` and
     `VERCEL_PROJECT_ID` (values are in `.vercel/project.json` after
     `vercel link`). The workflow's **Deploy to Vercel** step then runs
     `vercel deploy --prod` after the blog commit; if `VERCEL_TOKEN` is empty
     the step is skipped with a message.
6. Run the workflow manually once to verify. After that, the Mon/Wed/Fri
   schedule commits the new post and deploys it.

The `GOOGLE_API_KEY` and `GOOGLE_CX` secrets are optional: if they are missing or
return `403` (Google closed Custom Search to new customers), the agent switches
to Google Trends / Google News RSS for topic discovery.

## Admin routes

| Route               | Page             |
| ------------------- | ---------------- |
| `/admin/login`      | Sign in          |
| `/admin`            | Dashboard        |
| `/admin/about`      | About editor     |
| `/admin/skills`     | Skills           |
| `/admin/education`  | Education        |
| `/admin/projects`   | Projects         |
| `/admin/messages`   | Contact messages |
| `/admin/content`    | Site content    |
| `/admin/settings`   | Settings         |

All `/admin/*` pages except the login screen are wrapped in `RequireAuth`; the
server also protects every `/api/admin/*` endpoint with `requireAuth`.

## API overview

Public:

- `GET /api/health`
- `GET /api/portfolio` — profile, skills, education, projects, social links and
  public settings
- `POST /api/messages` — contact form (validated, rate-limited, honeypot-aware)

Auth:

- `POST /api/auth/login`
- `GET /api/auth/me`
- `POST /api/auth/logout`

Admin (session required):

- `GET /api/admin/bootstrap`
- `GET /api/admin/stats`
- `PUT /api/admin/profile`
- `PUT /api/admin/settings`
- `PUT /api/admin/account`
- `PUT /api/admin/password`
- `GET|POST /api/admin/skills`, `PUT|DELETE /api/admin/skills/:id`
- `GET|POST /api/admin/education`, `PUT|DELETE /api/admin/education/:id`
- `GET|POST /api/admin/projects`, `PUT|DELETE /api/admin/projects/:id`
- `GET /api/admin/messages`, `PATCH|DELETE /api/admin/messages/:id`
- `POST /api/admin/messages/read-all`
- `POST /api/admin/upload`

## Environment variables

| Variable                    | Purpose                                                        |
| --------------------------- | -------------------------------------------------------------- |
| `PORT`                      | API / production server port (currently `8765`)                |
| `ADMIN_NAME`                | Admin display name used on first seed                          |
| `ADMIN_EMAIL`               | Admin login email used on first seed                           |
| `ADMIN_PASSWORD`            | Admin password used on first seed                              |
| `CLIENT_ORIGIN`             | Extra allowed browser origins, comma separated                 |
| `DB_PATH`                   | Optional SQLite path override (relative to project root)       |
| `UPLOADS_DIR`               | Optional upload directory override                             |
| `STATIC_DIR`                | Optional frontend directory to serve                           |
| `SUPABASE_URL`               | Supabase project URL — enables the Supabase Postgres backend  |
| `SUPABASE_SERVICE_KEY`      | Supabase service (or anon) key for the backend                |
| `BREVO_API_KEY`             | Brevo API key for contact notification emails (server only)    |
| `BREVO_SENDER_EMAIL`        | Verified Brevo sender address                                  |
| `BREVO_SENDER_NAME`         | Sender display name                                            |
| `CONTACT_NOTIFICATION_EMAIL`| Inbox that receives contact notifications                      |
| `GROQ_API_KEY`              | Groq key for the auto blog writer (server/CI only)              |
| `GROQ_MODEL`                | Optional Groq model (default `openai/gpt-oss-120b`)            |
| `PIXABAY_API_KEY`           | Pixabay key for auto blog cover images + admin image search    |
| `GOOGLE_API_KEY`            | Optional Google Custom Search API key (RSS fallback if closed) |
| `GOOGLE_CX`                 | Optional Google Programmable Search Engine ID (`cx`)           |
| `VITE_SITE_URL`             | Public site URL used in metadata and `sitemap.xml`             |
| `VITE_CONTACT_EMAIL`        | Fallback public contact email                                  |
| `VITE_CONTACT_PHONE`        | Fallback public phone number                                   |
| `VITE_PROJECT_URL`          | Fallback project link                                          |
| `VITE_GAME_URL`             | Fallback game link                                             |

> **Never prefix secrets with `VITE_`.** Vite inlines every `VITE_*` value into
> the browser bundle. `BREVO_API_KEY`, `ADMIN_PASSWORD` and session secrets must
> remain server-only.

## Data and uploads

- Database: `server/data/portfolio.db` (SQLite, WAL mode) by default, or
  **Supabase Postgres** when `SUPABASE_URL` + `SUPABASE_SERVICE_KEY` are set.
- Uploaded images: `server/uploads/`.
- Seed content: `src/data/seed.js` — imported by both the React fallback data
  and the server's first-run seed.
- Both runtime paths are gitignored. Back them up before moving hosts.
- Deleting the database and restarting recreates the seed and admin account, but
  **destroys all content and messages**.

## Database: Supabase (optional)

The admin API can run on **Supabase Postgres** instead of the local SQLite file:

1. Create a Supabase project (Postgres) at https://supabase.com.
2. Run `server/supabase/schema.sql` in the Supabase SQL editor.
3. Copy the project URL and a Postgres key (service role recommended) into
   `.env`:

```dotenv
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_SERVICE_KEY=your-postgres-service-key
```

4. Restart the API (`npm run dev:api` or `npm run serve:local`).

When both variables are set the whole backend — profile, skills, education,
projects, messages, settings and sessions — is stored in Supabase. When they are
missing, the API falls back to the local SQLite database at
`server/data/portfolio.db`.

## Project structure

```
index.html                    # Vite entry, SEO/social meta, fonts
server/
  index.js                    # HTTP server entry
  app.js                      # Express app, routes, auth, uploads, SPA fallback
  config.js                   # env loading, paths, limits
  db.js                       # schema, seed, queries, mappers
  auth.js                     # sessions, cookies, rate limiting
  password.js                 # scrypt hash / verify
  validation.js               # request validation helpers
  brevo.js                    # contact notification email
  data/portfolio.db           # runtime database (gitignored)
  uploads/                    # runtime image uploads (gitignored)
src/
  main.jsx                    # React root + global styles
  App.jsx                     # Public/admin router
  pages/PortfolioPage.jsx     # Public page + Lenis smooth scroll
  context/
    PortfolioContext.jsx      # Fetches /api/portfolio, applies theme + SEO
    AuthContext.jsx           # Session state, login/logout
  lib/
    api.js                    # fetch wrapper, upload, unauthorized handling
    sync.js                   # BroadcastChannel refresh events
    format.js                 # date / year / initials helpers
  components/                 # Public sections and shared visual pieces
  admin/
    RequireAuth.jsx
    admin.css                 # Namespaced `adm-*` admin styling
    layout/                   # Admin shell, sidebar, topbar
    components/               # Modal, toast, fields, charts, upload, etc.
    pages/                    # Dashboard, About, Skills, Education, ...
  styles/portfolio.css        # Public theme palettes + new section styles
  data/
    seed.js                   # Canonical starter content (shared)
    portfolio.js              # Public fallback data
    blogs.json                # Public blog cards + auto-published posts
    blogs.js                  # Thin adapter that exports blogs.json
public/
  img/                        # Portrait, photos and project screenshots
  sitemap.xml                 # Regenerated by the auto blog agent
  favicon.svg
  manifest.webmanifest
  og-image.jpg
  robots.txt
scripts/
  auto-blog.mjs               # Auto blog agent (topic → Groq → Pixabay → git)
.github/workflows/
  daily-blog.yml              # Mon/Wed/Fri 10:00 IST schedule + manual run
tools/
  build-preview.mjs           # WASM local preview builder
  preview-base.css            # Tailwind snapshot used by the preview build
deployed-original/            # Original downloaded production build (reference)
```

## Content workflow

1. Sign in at `/admin/login`.
2. Edit a section and save. Saves broadcast a `portfolio:refresh` event through
   `BroadcastChannel` and a window event, so open public tabs refresh.
3. For marketing copy, navigation, headings and images, use **Admin → Site
   Content**. Saving there writes the same public settings and publishes them.
4. Upload images in the relevant editor. Files are stored in `server/uploads/`
   and served from `/uploads/...`.
5. Check the public site. The public provider also refreshes when the tab gains
   focus.
6. Use **Settings → Security** to replace the seeded password.

## Security notes

- Passwords are hashed with scrypt; plaintext passwords are never stored.
- Sessions are random 32-byte tokens, stored hashed in the database (SQLite or
  Supabase Postgres), sent in an `HttpOnly`, `SameSite=Lax` cookie, and expire
  after 7 days.
- Changing the password rotates sessions and revokes the old ones.
- Login and contact submissions are rate-limited.
- State-changing requests check the `Origin` header.
- Uploads are limited to 5 MB and validated image MIME types.
- Admin API routes return `401` without a valid session; the React router
  redirects to `/admin/login`.
- Contact messages are stored in the database (SQLite or Supabase Postgres)
  even if email delivery is unavailable.

## Deployment checklist

1. Set production values in `.env` (strong `ADMIN_PASSWORD`, real `PORT`,
   `CLIENT_ORIGIN`, Brevo credentials, and optionally `SUPABASE_URL` /
   `SUPABASE_SERVICE_KEY` to move the database to Supabase).
2. Run `npm run build`.
3. Start with `npm run start` behind an HTTPS reverse proxy.
4. Persist `server/data/` and `server/uploads/` on a volume; include them in
   backups.
5. Do not expose `.env`, `server/data/` or `server/uploads/` as static files.
6. Change the admin password in Settings after the first login.

## Notes

- The contact form posts to `POST /api/messages`; messages appear in the admin
  inbox and a notification is sent through Brevo when configured.
- `deployed-original/` is the original build downloaded from the live site. It
  is kept for visual comparison and is not part of the source build.
- Fonts: Anton, Caveat and Press Start 2P (Google Fonts), Satoshi (Fontshare).
- Project links: https://vishwas-sanitary-web.vercel.app/ and
  https://snake-game-3425.ai.studio/
