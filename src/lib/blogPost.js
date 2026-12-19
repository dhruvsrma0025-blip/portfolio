/**
 * Normalize a blog post from any source (admin DB API or static `src/data/blogs.js`)
 * into the shape used by `BlogCard` and `BlogPostPage`.
 * Keeps every original key; fills `image`, `href`, `tag`, `date`, etc.
 */
import { readingTimeLabel } from "./blogRules";

export function normalizeBlog(post) {
  if (!post || typeof post !== "object") return post;
  const slug = post.slug || "";
  const title = post.title || "";
  const description = post.description || post.excerpt || post.tagline || "";
  return {
    ...post,
    slug,
    title,
    description,
    excerpt: post.excerpt || post.description || "",
    // Admin blogs store `coverImage`; JSON/static cards use `image`.
    image: post.image || post.coverImage || "",
    imageAlt: post.imageAlt || post.image_alt || title || "",
    // JSON/static cards use `tag`; admin blogs use `category`.
    tag: post.tag || post.category || "",
    category: post.category || post.tag || "",
    // JSON/static cards use `slug`; older cards may provide `href`.
    href: post.href || (slug ? `/blog/${slug}` : null),
    // JSON cards use `date`; admin blogs use publishedAt.
    date:
      post.date ||
      (post.publishedAt ? String(post.publishedAt).slice(0, 10) : "") ||
      (post.createdAt ? String(post.createdAt).slice(0, 10) : ""),
    publishedAt: post.publishedAt || "",
    updatedAt: post.updatedAt || "",
    author: post.author || post.authorName || "",
    readingTime: post.readingTime || (post.content ? readingTimeLabel(post.content) : ""),
  };
}

/**
 * Combine admin/API blogs with the static `blogs.json` cards.
 * API posts win when both share a slug, and the newest posts come first.
 */
export function mergeBlogPosts(apiBlogs, staticPosts = []) {
  const seen = new Set();
  const posts = [];

  const add = (raw) => {
    const post = normalizeBlog(raw);
    if (!post) return;
    const key = String(post.slug || post.title || "").trim().toLowerCase();
    if (!key || seen.has(key)) return;
    seen.add(key);
    posts.push(post);
  };

  if (Array.isArray(apiBlogs)) apiBlogs.forEach(add);
  if (Array.isArray(staticPosts)) staticPosts.forEach(add);

  return posts.sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
}
