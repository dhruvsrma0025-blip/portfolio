# Dhruv Sharma — Portfolio

A single-page personal portfolio built with **React 19**, **Vite** and
**Tailwind CSS v4**. Scrapbook-inspired design with film-strip borders, paper
notes, tape, star stickers and scroll-reveal animations.

**Live site:** https://portfolio-website-9fa.app.orvisai.com

## Quick start

```bash
npm install
npm run dev
```

Open http://localhost:5173

## Scripts

| Command                 | Description                                      |
| ----------------------- | ------------------------------------------------ |
| `npm run dev`           | Start the Vite dev server (http://localhost:5173) |
| `npm run build`         | Build for production into `dist/`                 |
| `npm run preview`       | Preview the Vite production build                 |
| `npm run preview:local` | Build a preview using WASM (no native binaries)   |
| `npm run serve:local`   | Serve `preview/` at http://localhost:8765         |

### If native binaries are blocked

Some Windows machines have an Application Control policy that blocks native
`esbuild` / `rolldown` binaries. In that case `npm run dev` and `npm run build`
will fail. Use the WASM-based preview instead:

```bash
npm run preview:local
npm run serve:local
```

Then open http://localhost:8765. Stop the server before rebuilding.

> This fallback uses the original compiled stylesheet and `esbuild-wasm`, so it
> is only for local preview. A normal machine can use the standard Vite commands.

## Project structure

```
index.html                 # Vite entry, SEO/social meta, font links
src/
  main.jsx                 # React root
  App.jsx                  # Page composition + Lenis smooth scroll
  index.css                # Tailwind theme + custom scrapbook classes
  data/portfolio.js        # All text, links, projects, skills, education
  hooks/useReveal.js       # Scroll-reveal IntersectionObserver hook
  components/
    Header.jsx
    Hero.jsx
    Marquee.jsx
    TableOfContents.jsx
    About.jsx
    Skills.jsx
    Education.jsx
    Projects.jsx
    Contact.jsx
    Reveal.jsx
    StarSticker.jsx
    Tape.jsx
public/
  img/                     # Portrait, photos and project screenshots
  favicon.svg
  manifest.webmanifest
  og-image.jpg
  robots.txt
deployed-original/         # Original downloaded production build (reference)
```

## Customizing

- **Content:** edit `src/data/portfolio.js` — name, role, about text, skills,
  education, projects, links and star positions.
- **Contact details:** `.env` (`VITE_CONTACT_EMAIL`, `VITE_CONTACT_PHONE`).
- **Project links:** `.env` (`VITE_PROJECT_URL`, `VITE_GAME_URL`).
- **Contact form email:** `.env` (`BREVO_API_KEY`, `BREVO_SENDER_EMAIL`,
  `BREVO_SENDER_NAME`, `CONTACT_NOTIFICATION_EMAIL`). These are server-only —
  never prefix them with `VITE_`, or they would leak into the browser bundle.
- **Colors / fonts:** `@theme` block in `src/index.css`.
- **Images:** replace files in `public/img/` (keep the same filenames) or update
  paths in `src/data/portfolio.js`.

## Links

- Website project: https://vishwas-sanitary-web.vercel.app/
- Snake game: https://snake-game-3425.ai.studio/

## Notes

- The contact form POSTs to `POST /api/messages`. Messages are saved in the
  admin inbox and a notification email is sent through Brevo. The API key is
  read server-side from `BREVO_API_KEY` and is never shipped to the browser.
- `deployed-original/` is the original build downloaded from the live site. It
  is kept for visual comparison and is not part of the source build.
- Fonts: Anton, Caveat and Press Start 2P (Google Fonts), Satoshi (Fontshare).
