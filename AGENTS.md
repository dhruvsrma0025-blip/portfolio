# AGENTS.md

Instructions for AI coding agents working on this repository.

## Project

Personal portfolio of **Dhruv Sharma** — digital marketer and AI web builder.
Built with **React 19 + Vite + Tailwind CSS v4**. Single page, anchored
sections, scrapbook / film-strip visual style.

## Commands

```bash
npm install            # install dependencies
npm run dev            # start dev server (http://localhost:5173)
npm run build          # production build -> dist/
npm run preview        # preview production build (http://localhost:4173)
npm run preview:local  # WASM preview build -> preview/ (no native binaries)
npm run serve:local    # serve preview/ at http://localhost:8765
```

If an Application Control policy blocks native esbuild/rolldown binaries, use
`preview:local` + `serve:local`. Stop the server before rebuilding `preview/`.

## Structure

```
index.html                 # Vite entry + SEO / social meta + font links
src/main.jsx               # React root
src/App.jsx                # Page composition + Lenis smooth scroll + anchor handling
src/index.css              # Tailwind v4 theme, custom classes, keyframes
src/data/portfolio.js      # ALL page content (edit here first)
src/hooks/useReveal.js     # IntersectionObserver scroll-reveal hook
src/components/            # One component per page section / reusable UI
public/                    # Images, favicon, manifest, og-image, robots.txt
deployed-original/         # Original downloaded production build (reference only)
```

## Editing content

- Text, links, education, skills, projects and star positions live in
  `src/data/portfolio.js`.
- Contact email, phone and project URLs can be overridden with `.env`
  (`VITE_CONTACT_EMAIL`, `VITE_CONTACT_PHONE`, `VITE_PROJECT_URL`,
  `VITE_GAME_URL`).
- Images live in `public/img/` and are referenced with root-relative paths
  (`/img/...`).
- Keep the existing visual language: paper notes, tape, star stickers,
  film-strip borders, corkboard background, handwritten marker headings.

## Styling rules

- Tailwind v4 utilities are used directly in JSX.
- Theme tokens are defined in `@theme` inside `src/index.css`:
  `--color-canvas`, `--color-ink`, `--color-accent`, `--color-paper`,
  `--font-display`, `--font-body`, `--font-marker`, `--font-pixel`.
- Custom classes (`.corkboard`, `.film-strip`, `.paper-note`, `.tape`,
  `.reveal`, `.torn-bottom`, `.ribbon`, `.star-sticker`, `.grain`) must stay in
  `src/index.css`.
- Scroll-reveal elements use the `<Reveal>` component; do not remove the
  `reveal` class or the IntersectionObserver hook.

## Notes

- `deployed-original/` is a frozen copy of the original hosted build. Do not
  edit it; it exists for visual comparison only.
- The contact form POSTs to `POST /api/messages`. The Express server saves each
  message and sends a notification via Brevo using the server-only
  `BREVO_API_KEY`. Never add that key to a `VITE_` variable — `VITE_*` values
  are inlined into the client bundle.
- Run `npm run build` before shipping to verify the build passes.
