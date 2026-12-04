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
  return {
    ...post,
    slug,
    title,
    // Admin blogs store `coverImage`; static cards use `image`.
    image: post.image || post.coverImage || "",
    imageAlt: post.imageAlt || post.image_alt || title || "",
    // Static cards use `tag`; admin blogs use `category`.
    tag: post.tag || post.category || "",
    category: post.category || post.tag || "",
    // Static cards provide `href`; admin blogs are /blog/<slug>.
    href: post.href || (slug ? `/blog/${slug}` : null),
    // Static cards use `date`; admin blogs use publishedAt.
    date: post.date || (post.publishedAt ? String(post.publishedAt).slice(0, 10) : "") || (post.createdAt ? String(post.createdAt).slice(0, 10) : ""),
    publishedAt: post.publishedAt || "",
    updatedAt: post.updatedAt || "",
    author: post.author || post.authorName || "",
    readingTime: post.readingTime || (post.content ? readingTimeLabel(post.content) : ""),
  };
}
