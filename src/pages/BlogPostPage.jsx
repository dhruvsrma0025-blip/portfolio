import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import Header from "../components/Header";
import { usePortfolio } from "../context/PortfolioContext";
import { blogPosts } from "../data/blogs";
import { mediaUrl } from "../lib/api";
import { mergeBlogPosts } from "../lib/blogPost";
import { renderMarkdown } from "../lib/markdown";
import { canonicalUrlFor, readingTimeLabel } from "../lib/blogRules";
import { absoluteUrl, normalizeSiteUrl, originBase } from "../lib/seo";

const externalPattern = /^https?:\/\//i;
// Static files (PDF, images, ...) must not go through React Router.
const filePattern = /\.[a-z0-9]+([?#].*)?$/i;
const PLACEHOLDER = "/img/blog-placeholder.svg";

function Section({ title, children }) {
  return (
    <section className="pf-blog-post-section">
      <h2 className="pf-blog-post-section-title">{title}</h2>
      {children}
    </section>
  );
}

function ActionLink({ href, children, primary }) {
  const className = primary
    ? "pf-blog-post-link pf-blog-post-link-primary"
    : "pf-blog-post-link";
  if (externalPattern.test(href)) {
    return (
      <a className={className} href={href} target="_blank" rel="noreferrer">
        {children}
      </a>
    );
  }
  if (filePattern.test(href)) {
    return (
      <a className={className} href={href}>
        {children}
      </a>
    );
  }
  return (
    <Link className={className} to={href}>
      {children}
    </Link>
  );
}

function setMeta(selector, attribute, value) {
  let element = document.head.querySelector(selector);
  if (!element) {
    element = document.createElement("meta");
    const nameMatch = selector.match(/\[name="([^"]+)"\]/);
    const propertyMatch = selector.match(/\[property="([^"]+)"\]/);
    if (nameMatch) element.setAttribute("name", nameMatch[1]);
    if (propertyMatch) element.setAttribute("property", propertyMatch[1]);
    document.head.appendChild(element);
  }
  element.setAttribute(attribute, value || "");
}

function setCanonical(canonicalUrl) {
  let canonical = document.head.querySelector('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement("link");
    canonical.setAttribute("rel", "canonical");
    document.head.appendChild(canonical);
  }
  canonical.setAttribute("href", canonicalUrl);
}

/** Full detail page for a single blog card: /blog/<slug> */
export default function BlogPostPage() {
  const { slug } = useParams();
  const { blogs, profile } = usePortfolio();

  // Same data source as the blog list: API blogs + static `src/data/blogs.json`.
  const posts = mergeBlogPosts(blogs, blogPosts);
  const post = posts.find((p) => (p.slug || p.title) === slug);

  const links = Array.isArray(post?.links) ? post.links : [];
  const builtWith = Array.isArray(post?.builtWith) ? post.builtWith : [];
  const whatIDid = Array.isArray(post?.whatIDid) ? post.whatIDid : [];
  const difficulties = Array.isArray(post?.difficulties) ? post.difficulties : [];
  const learned = Array.isArray(post?.learned) ? post.learned : [];
  const screenshots = Array.isArray(post?.screenshots) ? post.screenshots : [];
  const faqs = Array.isArray(post?.faqs) ? post.faqs : [];
  const internalLinks = Array.isArray(post?.internalLinks) ? post.internalLinks : [];
  const tags = Array.isArray(post?.tags) ? post.tags : [];

  // --- Per-post SEO (fields 5,7,8,12,13,21,25) ----------------------------
  const siteUrl = normalizeSiteUrl(profile?.siteUrl) || originBase();
  const canonicalUrl = post
    ? post.canonicalUrl || canonicalUrlFor(siteUrl, post.slug || slug)
    : "";
  const metaTitle = post
    ? post.metaTitle || `${post.title} | ${post.author || profile?.name || ""}`.replace(/\s*\|\s*$/, "")
    : "";
  const metaDescription = post ? post.metaDescription || post.excerpt || post.tagline || "" : "";
  const ogImage = post
    ? absoluteUrl(siteUrl, post.image || "") || absoluteUrl(siteUrl, "/og-image.jpg")
    : "";

  useEffect(() => {
    if (!post) return undefined;
    // Capture current values so we can restore them when leaving the page.
    const previousTitle = document.title;
    const robotsEl = document.head.querySelector('meta[name="robots"]');
    const previousRobots = robotsEl?.getAttribute("content") || "index, follow";
    const canonicalEl = document.head.querySelector('link[rel="canonical"]');
    const previousCanonical = canonicalEl?.getAttribute("href") || "";
    const previousDescription = document.head.querySelector('meta[name="description"]')?.getAttribute("content") || "";

    const apply = () => {
      document.title = metaTitle || post.title;
      setMeta('meta[name="description"]', "content", metaDescription);
      setMeta('meta[name="robots"]', "content", post.noindex ? "noindex, nofollow" : "index, follow");
      setMeta('meta[name="author"]', "content", post.author || profile?.name || "");
      setCanonical(canonicalUrl);
      setMeta('meta[property="og:type"]', "content", "article");
      setMeta('meta[property="og:title"]', "content", metaTitle);
      setMeta('meta[property="og:description"]', "content", metaDescription);
      setMeta('meta[property="og:image"]', "content", ogImage);
      setMeta('meta[property="og:image:secure_url"]', "content", ogImage);
      setMeta('meta[property="og:image:alt"]', "content", post.imageAlt || post.title || "");
      setMeta('meta[property="og:url"]', "content", canonicalUrl);
      setMeta('meta[name="twitter:card"]', "content", "summary_large_image");
      setMeta('meta[name="twitter:title"]', "content", metaTitle);
      setMeta('meta[name="twitter:description"]', "content", metaDescription);
      setMeta('meta[name="twitter:image"]', "content", ogImage);
      setMeta('meta[name="twitter:image:alt"]', "content", post.imageAlt || post.title || "");
    };
    apply();
    // PortfolioProvider re-applies site-wide SEO after this effect; re-apply
    // our per-post values afterwards so per-post title/canonical/robots win.
    const handle = typeof queueMicrotask === "function" ? queueMicrotask(apply) : setTimeout(apply, 0);
    return () => {
      if (typeof handle === "number") clearTimeout(handle);
      // Restore site-wide values when leaving the blog post.
      document.title = previousTitle;
      setMeta('meta[name="robots"]', "content", previousRobots);
      setMeta('meta[name="description"]', "content", previousDescription);
      setMeta('meta[property="og:type"]', "content", "website");
      if (previousCanonical) setCanonical(previousCanonical);
    };
  }, [post, metaTitle, metaDescription, canonicalUrl, ogImage, profile?.name]);

  const hasContent = Boolean(post?.content && post.content.trim());
  const hasLegacy = Boolean(
    post?.goal ||
      post?.tool?.name ||
      post?.tool?.details ||
      whatIDid.length ||
      difficulties.length ||
      learned.length ||
      screenshots.length,
  );
  const readingTime = post ? readingTimeLabel(post.content || "") : "";
  const heroImage = post?.image || post?.coverImage || "";

  return (
    <main className="relative" id="top">
      <Header />

      <section className="pf-blog pf-blog-post">
        <div className="pf-blog-inner pf-blog-post-inner">
          <Link className="pf-blog-back" to="/blog">
            &larr; Back to Blog
          </Link>

          {!post ? (
            <div className="pf-blog-empty" role="status">
              <p>Post not found.</p>
              <p>
                <Link to="/blog">Go back to the blog</Link>
              </p>
            </div>
          ) : (
            <article className="pf-blog-post-article">
              {/* Top image section */}
              <div className="pf-blog-post-hero">
                {heroImage ? (
                  <img
                    src={mediaUrl(heroImage)}
                    alt={post.imageAlt || post.title || ""}
                    loading="lazy"
                    decoding="async"
                    onError={(event) => {
                      if (event.currentTarget.src.endsWith(PLACEHOLDER)) return;
                      event.currentTarget.src = PLACEHOLDER;
                    }}
                  />
                ) : (
                  <span className="pf-blog-card-noimg" aria-hidden="true">
                    {(post.title || "B").trim().charAt(0).toUpperCase() || "B"}
                  </span>
                )}
              </div>

              <header className="pf-blog-post-header">
                <p className="pf-blog-kicker">blog</p>
                <div className="pf-blog-post-meta">
                  {post.tag ? <span className="pf-blog-tag">{post.tag}</span> : null}
                  {post.author ? <span className="pf-blog-post-author">{post.author}</span> : null}
                  {post.date ? <time dateTime={post.date}>{post.date}</time> : null}
                  {hasContent ? <span className="pf-blog-reading-time">{readingTime}</span> : null}
                  {post.updatedAt && post.updatedAt.slice(0, 10) !== post.date ? (
                    <span className="pf-blog-updated">Updated {post.updatedAt.slice(0, 10)}</span>
                  ) : null}
                </div>
                {/* Only one H1 on the page (field 15). */}
                <h1 className="pf-blog-post-title">{post.title}</h1>
                {post.tagline ? (
                  <p className="pf-blog-post-tagline">{post.tagline}</p>
                ) : post.excerpt ? (
                  <p className="pf-blog-post-tagline">{post.excerpt}</p>
                ) : null}

                {/* Game link + GitHub repo + full PDF, shown at the top */}
                {links.length || post.pdfHref ? (
                  <div className="pf-blog-post-links">
                    {links.map((link, index) => (
                      <ActionLink key={link.href || link.label} href={link.href} primary={index === 0}>
                        {link.label || link.href}
                      </ActionLink>
                    ))}
                    {post.pdfHref ? <ActionLink href={post.pdfHref}>Full blog PDF</ActionLink> : null}
                  </div>
                ) : null}

                {builtWith.length ? (
                  <p className="pf-blog-post-builtwith">Built with: {builtWith.join(", ")}</p>
                ) : null}

                {tags.length ? (
                  <div className="pf-blog-post-tags">
                    {tags.map((t) => <span className="pf-blog-tag" key={t}>{t}</span>)}
                  </div>
                ) : null}
              </header>

              {hasContent ? (
                <>
                  {/* Markdown content (admin blogs + auto blog agent + JSON cards). */}
                  <div className="pf-blog-post-text pf-blog-content" dangerouslySetInnerHTML={{ __html: renderMarkdown(post.content) }} />

                  {/* Field 17: internal links */}
                  {internalLinks.length ? (
                    <Section title="Related reading">
                      <ul className="pf-blog-post-list">
                        {internalLinks.map((link, index) => (
                          <li key={index}><ActionLink href={link.href}>{link.label || link.href}</ActionLink></li>
                        ))}
                      </ul>
                    </Section>
                  ) : null}

                  {/* Field 16: FAQs */}
                  {faqs.length ? (
                    <Section title="FAQs">
                      <div className="pf-blog-faqs">
                        {faqs.map((faq, index) => (
                          <details className="pf-blog-faq" key={index}>
                            <summary>{faq.question}</summary>
                            <p>{faq.answer}</p>
                          </details>
                        ))}
                      </div>
                    </Section>
                  ) : null}

                  {/* Field 22: author box */}
                  {post.author ? (
                    <aside className="pf-blog-author-box">
                      <strong>{post.author}</strong>
                      <span>Author</span>
                    </aside>
                  ) : null}
                </>
              ) : null}

              {hasLegacy ? (
                <>
                  {/* Legacy static-card structure, kept for the older JSON cards. */}
                  {post.goal ? (
                    <Section title="Goal">
                      <p className="pf-blog-post-text">{post.goal}</p>
                    </Section>
                  ) : null}

                  {post.tool?.name || post.tool?.details ? (
                    <Section title="Tool Used">
                      {post.tool?.name ? (
                        <p className="pf-blog-post-text"><strong>{post.tool.name}</strong></p>
                      ) : null}
                      {post.tool?.details ? <p className="pf-blog-post-text">{post.tool.details}</p> : null}
                    </Section>
                  ) : null}

                  {whatIDid.length ? (
                    <Section title="What I Did">
                      <ol className="pf-blog-post-list">{whatIDid.map((item, index) => <li key={index}>{item}</li>)}</ol>
                    </Section>
                  ) : null}

                  {difficulties.length ? (
                    <Section title="Difficulties and Solutions">
                      <div className="pf-blog-post-table-wrap">
                        <table className="pf-blog-post-table">
                          <thead><tr><th>Problem</th><th>Solution</th></tr></thead>
                          <tbody>
                            {difficulties.map((row, index) => (
                              <tr key={index}><td>{row.problem}</td><td>{row.solution}</td></tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </Section>
                  ) : null}

                  {learned.length ? (
                    <Section title="What I Learned">
                      <ul className="pf-blog-post-list">{learned.map((item, index) => <li key={index}>{item}</li>)}</ul>
                    </Section>
                  ) : null}

                  {screenshots.length ? (
                    <Section title="Screenshots">
                      <div className="pf-blog-post-shots">
                        {screenshots.map((shot, index) => (
                          <figure key={index} className="pf-blog-post-shot">
                            <img
                              src={mediaUrl(shot.src)}
                              alt={shot.alt || shot.caption || ""}
                              loading="lazy"
                              decoding="async"
                              onError={(event) => { if (!event.currentTarget.src.endsWith(PLACEHOLDER)) event.currentTarget.src = PLACEHOLDER; }}
                            />
                            {shot.caption ? <figcaption>{shot.caption}</figcaption> : null}
                          </figure>
                        ))}
                      </div>
                    </Section>
                  ) : null}
                </>
              ) : null}
            </article>
          )}
        </div>
      </section>
    </main>
  );
}
