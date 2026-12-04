import { Link } from "react-router-dom";
import { mediaUrl } from "../lib/api";
import { normalizeBlog } from "../lib/blogPost";

const externalPattern = /^https?:\/\//i;
// Static files (PDF, images, ...) must not go through React Router.
const filePattern = /\.[a-z0-9]+([?#].*)?$/i;

const PLACEHOLDER = "/img/blog-placeholder.svg";

/** A single blog card. Renders as a link when `href` is provided. */
export default function BlogCard({ post }) {
  const p = normalizeBlog(post) || {};
  const { title, excerpt, image, imageAlt, tag, date, href, readingTime } = p;

  const inner = (
    <>
      <div className="pf-blog-card-media">
        {image ? (
          <img
            src={mediaUrl(image)}
            alt={imageAlt || title || ""}
            loading="lazy"
            decoding="async"
            onError={(event) => {
              // Linked image removed elsewhere -> show a placeholder.
              if (event.currentTarget.src.endsWith(PLACEHOLDER)) return;
              event.currentTarget.src = PLACEHOLDER;
            }}
          />
        ) : (
          <span className="pf-blog-card-noimg" aria-hidden="true">
            {(title || "B").trim().charAt(0).toUpperCase() || "B"}
          </span>
        )}
      </div>
      <div className="pf-blog-card-body">
        <div className="pf-blog-card-meta">
          {tag ? <span className="pf-blog-tag">{tag}</span> : null}
          {date ? <time dateTime={date}>{date}</time> : null}
          {readingTime ? <span className="pf-blog-reading-time">{readingTime}</span> : null}
        </div>
        <h2 className="pf-blog-card-title">{title}</h2>
        {excerpt ? <p className="pf-blog-card-excerpt">{excerpt}</p> : null}
        {href ? (
          <span className="pf-blog-card-readmore" aria-hidden="true">
            Read more <span className="pf-blog-card-readmore-arrow">&rarr;</span>
          </span>
        ) : null}
      </div>
    </>
  );

  const className = "pf-blog-card";

  if (!href) {
    return <article className={className}>{inner}</article>;
  }

  if (externalPattern.test(href)) {
    return (
      <a className={className} href={href} target="_blank" rel="noreferrer">
        {inner}
      </a>
    );
  }

  if (filePattern.test(href)) {
    return (
      <a className={className} href={href}>
        {inner}
      </a>
    );
  }

  return (
    <Link className={className} to={href}>
      {inner}
    </Link>
  );
}
