// Helpers to normalise project objects (from the API, seed data or the
// `src/data/projectDetails.js` central config) into one consistent shape.

/** lowercase-kebab-case slug from a title. */
export function slugify(value) {
  return String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** first truthy (non-empty) value, or undefined. */
function pick(...values) {
  for (const value of values) {
    if (value === undefined || value === null) continue;
    if (typeof value === "string" && value.trim() === "") continue;
    if (Array.isArray(value) && value.length === 0) continue;
    return value;
  }
  return undefined;
}

function toArray(value) {
  if (Array.isArray(value)) return value.filter(Boolean);
  if (value === undefined || value === null || value === "") return [];
  return [value];
}

/** normalise difficulties into [{ problem, solution }]. */
function toDifficulties(value) {
  return toArray(value)
    .map((item) => {
      if (typeof item === "string") return { problem: item, solution: "" };
      return {
        problem: item?.problem || item?.title || "",
        solution: item?.solution || item?.answer || "",
      };
    })
    .filter((row) => row.problem || row.solution);
}

/** normalise screenshots into [{ src, alt, caption }]. */
function toScreenshots(value) {
  return toArray(value)
    .map((item) => {
      if (typeof item === "string") return { src: item, alt: "", caption: "" };
      return {
        src: item?.src || item?.image || item?.url || "",
        alt: item?.alt || "",
        caption: item?.caption || "",
      };
    })
    .filter((shot) => shot.src);
}

/**
 * Merge a raw project (API / seed / fallback) with matching rich details from
 * `detailsBySlug` and expose the canonical field set. Nothing is invented:
 * missing data becomes empty strings / empty arrays so sections can be hidden.
 */
export function normalizeProject(project, detailsBySlug = {}) {
  const raw = project || {};
  const slug = raw.slug || slugify(raw.title);
  const extra = detailsBySlug[slug] || {};

  return {
    ...raw,
    slug,
    title: pick(raw.title, extra.title) || "",
    subtitle: pick(extra.subtitle, raw.subtitle) || "",
    shortDescription:
      pick(raw.shortDescription, raw.description, extra.shortDescription, extra.description) || "",
    image: pick(raw.image, extra.image) || "",
    techStack: toArray(pick(extra.techStack, raw.techStack, raw.technologies, extra.technologies)),
    liveLink: pick(raw.liveLink, raw.liveUrl, extra.liveLink, extra.liveUrl) || "",
    liveLabel: pick(extra.liveLabel, raw.liveLabel) || "",
    githubLink: pick(raw.githubLink, raw.githubUrl, extra.githubLink, extra.githubUrl) || "",
    goal: pick(extra.goal, raw.goal) || "",
    whatIDid: toArray(pick(extra.whatIDid, raw.whatIDid)),
    difficulties: toDifficulties(pick(extra.difficulties, raw.difficulties)),
    whatILearned: toArray(pick(extra.whatILearned, raw.whatILearned)),
    screenshots: toScreenshots(pick(extra.screenshots, raw.screenshots)),
  };
}
