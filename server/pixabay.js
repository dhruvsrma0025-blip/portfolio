/**
 * Pixabay image search (free stock photos/illustrations/vectors).
 *
 * Server-only: the API key never reaches the browser. Only safe, public image
 * links + attribution are returned. Only the image LINK is ever stored on a
 * blog (never image data). See https://pixabay.com/api/docs/
 */

import { PIXABAY_API_KEY } from "./config.js";
import { fail } from "./validation.js";

const PIXABAY_ENDPOINT = "https://pixabay.com/api/";
const PIXABAY_TIMEOUT_MS = 15000;

export function isPixabayConfigured() {
  return Boolean(PIXABAY_API_KEY);
}

function safeHttps(url) {
  return typeof url === "string" && /^https:\/\//i.test(url) ? url : "";
}

/** Map a raw Pixabay hit to a safe, minimal shape. */
function mapHit(hit) {
  const url = safeHttps(hit?.largeImageURL) || safeHttps(hit?.webformatURL) || safeHttps(hit?.previewURL);
  if (!url) return null;
  return {
    id: hit?.id ?? null,
    url, // direct image link (https) — this is what gets saved
    preview: safeHttps(hit?.previewURL) || url,
    thumb: safeHttps(hit?.webformatURL) || safeHttps(hit?.previewURL) || url,
    width: Number(hit?.imageWidth) || Number(hit?.webformatWidth) || 0,
    height: Number(hit?.imageHeight) || Number(hit?.webformatHeight) || 0,
    tags: typeof hit?.tags === "string" ? hit.tags : "",
    pageURL: safeHttps(hit?.pageURL),
    user: typeof hit?.user === "string" ? hit.user : "",
    source: "pixabay",
  };
}

/**
 * Search Pixabay. Returns { configured, total, images }.
 * `query` is required; results are safe-search filtered.
 */
export async function searchPixabayImages(query, { page = 1, perPage = 12, imageType = "photo", orientation = "" } = {}) {
  if (!isPixabayConfigured()) {
    return { configured: false, total: 0, images: [] };
  }
  const q = String(query || "").trim();
  if (!q) {
    fail(400, "Search query is required.");
  }

  const per = Math.min(50, Math.max(3, Number(perPage) || 12));
  const pg = Math.max(1, Number(page) || 1);

  const url = new URL(PIXABAY_ENDPOINT);
  url.searchParams.set("key", PIXABAY_API_KEY);
  url.searchParams.set("q", q.slice(0, 100));
  url.searchParams.set("image_type", ["photo", "illustration", "vector"].includes(imageType) ? imageType : "photo");
  url.searchParams.set("safesearch", "true");
  url.searchParams.set("per_page", String(per));
  url.searchParams.set("page", String(pg));
  if (orientation && ["horizontal", "vertical", "all"].includes(orientation)) {
    url.searchParams.set("orientation", orientation);
  }

  let response;
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(PIXABAY_TIMEOUT_MS) });
  } catch (error) {
    fail(502, `Could not reach Pixabay: ${error?.message || "network error"}`);
  }

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    // Never echo the key back; Pixabay error bodies don't include it.
    fail(502, `Pixabay error (${response.status}). ${detail.slice(0, 200)}`);
  }

  const data = await response.json().catch(() => null);
  const images = Array.isArray(data?.hits) ? data.hits.map(mapHit).filter(Boolean) : [];
  return { configured: true, total: Number(data?.total) || images.length, images };
}
