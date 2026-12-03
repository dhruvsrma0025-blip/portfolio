import { Link, useParams } from "react-router-dom";
import Header from "../components/Header";
import { usePortfolio } from "../context/PortfolioContext";
import { blogPosts } from "../data/blogs";
import { mediaUrl } from "../lib/api";

const externalPattern = /^https?:\/\//i;
// Static files (PDF, images, ...) must not go through React Router.
const filePattern = /\.[a-z0-9]+([?#].*)?$/i;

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

/** Full detail page for a single blog card: /blog/<slug> */
export default function BlogPostPage() {
  const { slug } = useParams();
  const { blogs } = usePortfolio();

  // Same data source as the blog list: API blogs win, else local `src/data/blogs.js`.
  const posts = Array.isArray(blogs) && blogs.length ? blogs : blogPosts;
  const post = posts.find((p) => (p.slug || p.title) === slug);

  const links = Array.isArray(post?.links) ? post.links : [];
  const builtWith = Array.isArray(post?.builtWith) ? post.builtWith : [];
  const whatIDid = Array.isArray(post?.whatIDid) ? post.whatIDid : [];
  const difficulties = Array.isArray(post?.difficulties) ? post.difficulties : [];
  const learned = Array.isArray(post?.learned) ? post.learned : [];
  const screenshots = Array.isArray(post?.screenshots) ? post.screenshots : [];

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
                {post.image ? (
                  <img
                    src={mediaUrl(post.image)}
                    alt={post.imageAlt || post.title || ""}
                    loading="lazy"
                    decoding="async"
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
                </div>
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
                      <ActionLink
                        key={link.href || link.label}
                        href={link.href}
                        primary={index === 0}
                      >
                        {link.label || link.href}
                      </ActionLink>
                    ))}
                    {post.pdfHref ? (
                      <ActionLink href={post.pdfHref}>Full blog PDF</ActionLink>
                    ) : null}
                  </div>
                ) : null}

                {builtWith.length ? (
                  <p className="pf-blog-post-builtwith">
                    Built with: {builtWith.join(", ")}
                  </p>
                ) : null}
              </header>

              {/* Goal */}
              <Section title="Goal">
                <p className="pf-blog-post-text">
                  {post.goal || "To be filled in later."}
                </p>
              </Section>

              {/* Tool used */}
              <Section title="Tool Used">
                <p className="pf-blog-post-text">
                  <strong>{post.tool?.name || "To be filled in later."}</strong>
                </p>
                {post.tool?.details ? (
                  <p className="pf-blog-post-text">{post.tool.details}</p>
                ) : null}
              </Section>

              {/* What I did */}
              {whatIDid.length ? (
                <Section title="What I Did">
                  <ol className="pf-blog-post-list">
                    {whatIDid.map((item, index) => (
                      <li key={index}>{item}</li>
                    ))}
                  </ol>
                </Section>
              ) : null}

              {/* Difficulties and solutions */}
              {difficulties.length ? (
                <Section title="Difficulties and Solutions">
                  <div className="pf-blog-post-table-wrap">
                    <table className="pf-blog-post-table">
                      <thead>
                        <tr>
                          <th>Problem</th>
                          <th>Solution</th>
                        </tr>
                      </thead>
                      <tbody>
                        {difficulties.map((row, index) => (
                          <tr key={index}>
                            <td>{row.problem}</td>
                            <td>{row.solution}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Section>
              ) : null}

              {/* What I learned */}
              {learned.length ? (
                <Section title="What I Learned">
                  <ul className="pf-blog-post-list">
                    {learned.map((item, index) => (
                      <li key={index}>{item}</li>
                    ))}
                  </ul>
                </Section>
              ) : null}

              {/* Screenshots */}
              {screenshots.length ? (
                <Section title="Game Screenshots">
                  <div className="pf-blog-post-shots">
                    {screenshots.map((shot, index) => (
                      <figure key={index} className="pf-blog-post-shot">
                        <img
                          src={mediaUrl(shot.src)}
                          alt={shot.alt || shot.caption || ""}
                          loading="lazy"
                          decoding="async"
                        />
                        {shot.caption ? <figcaption>{shot.caption}</figcaption> : null}
                      </figure>
                    ))}
                  </div>
                </Section>
              ) : null}
            </article>
          )}
        </div>
      </section>
    </main>
  );
}
