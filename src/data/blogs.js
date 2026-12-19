/**
 * Blog cards shown on the public `/blog` page and `/blog/:slug` detail pages.
 *
 * Source of truth is `blogs.json` (auto-updated by `scripts/auto-blog.mjs`).
 * Every card uses these fields:
 *   title, tag, description (2 lines), image, date, slug, content (markdown)
 *
 * Optional legacy fields (links, goal, tool, builtWith, whatIDid, difficulties,
 * learned, screenshots, pdfHref, ...) are still supported for the older cards.
 *
 * Do not hard-code cards in components — add or edit them in `blogs.json`.
 */
import blogs from "./blogs.json";

export const blogPosts = Array.isArray(blogs) ? blogs : [];

export default blogPosts;
