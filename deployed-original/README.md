# Dhruv Sharma — Portfolio (downloaded copy)

This folder contains the deployed files from https://portfolio-website-9fa.app.orvisai.com

## Files

```
index.html                  # Main page
assets/index-BvabOEjj.js    # App (React) bundle
assets/index-6y5oDqST.css   # Styles
img/                        # Photos and project screenshots
favicon.svg                 # Site icon
manifest.webmanifest        # PWA manifest
og-image.jpg                # Social share image (1200x630)
robots.txt                  # Crawler rules
```

The Snake Game project now links to https://snake-game-3425.ai.studio/

## Run locally

The site uses absolute paths and ES modules, so open it through a local server
(not by double-clicking index.html):

```powershell
python -m http.server 8765
```

Then open http://localhost:8765 in your browser.

> Note: Only the production build is publicly available; the original source
> code (React components, etc.) is not exposed by the deployed site.
