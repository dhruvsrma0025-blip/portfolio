/**
 * Minimal, safe markdown renderer for blog content.
 *
 * Supports the structure the Blog Agent produces:
 *   ## H2 / ### H3 headings, paragraphs, **bold**, *italic*, `code`,
 *   - bullet lists, 1. numbered lists, [text](url) links, ![alt](src) images,
 *   > quotes and --- rules. H1 inside content is rendered as H2.
 *
 * Safety: all source text is HTML-escaped; only whitelisted tags are emitted;
 * URLs are checked (http/https/relative/mailto; no javascript: or data:).
 */

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeUrl(raw) {
  const url = String(raw || "").trim();
  if (!url) return "";
  if (url.startsWith("/") && !url.startsWith("//")) return url;
  if (url.startsWith("#")) return url;
  if (/^https?:\/\//i.test(url)) return url;
  if (/^mailto:/i.test(url)) return url;
  return "";
}

const BROKEN_IMAGE_JS =
  "this.onerror=null;this.src='/img/blog-placeholder.svg';this.classList.add('is-broken');";

/** Inline markdown on raw (unescaped) text -> safe HTML. */
function inline(raw) {
  let text = String(raw);
  const slots = [];
  const stash = (html) => {
    slots.push(html);
    return `\u0000${slots.length - 1}\u0000`;
  };

  // Images first (they contain link-like syntax inside).
  text = text.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g, (_m, alt, src) => {
    const url = safeUrl(src);
    if (!url) return escapeHtml(alt);
    return stash(
      `<img src="${escapeHtml(url)}" alt="${escapeHtml(alt.trim())}" loading="lazy" decoding="async" class="pf-blog-inline-image" onerror="${BROKEN_IMAGE_JS}" />`,
    );
  });

  // Links.
  text = text.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, label, href) => {
    const url = safeUrl(href);
    if (!url) return escapeHtml(label);
    const external = /^https?:\/\//i.test(url);
    const rel = external ? ` rel="noreferrer noopener" target="_blank"` : "";
    return stash(`<a href="${escapeHtml(url)}"${rel}>${escapeHtml(label.trim())}</a>`);
  });

  let out = escapeHtml(text);
  // Bold, italic, inline code (on escaped text).
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");
  out = out.replace(/`([^`]+)`/g, "<code>$1</code>");
  // Restore stashed links/images.
  out = out.replace(/\u0000(\d+)\u0000/g, (_m, index) => slots[Number(index)] || "");
  return out;
}

/** Render markdown string to safe HTML. */
export function renderMarkdown(markdown) {
  const lines = String(markdown || "").replace(/\r\n/g, "\n").split("\n");
  const html = [];
  let listType = null; // "ul" | "ol" | null
  let paragraph = [];

  const closeList = () => {
    if (listType) {
      html.push(`</${listType}>`);
      listType = null;
    }
  };
  const flushParagraph = () => {
    if (paragraph.length) {
      html.push(`<p>${inline(paragraph.join(" "))}</p>`);
      paragraph = [];
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();

    if (!line.trim()) {
      flushParagraph();
      closeList();
      continue;
    }

    const heading = line.match(/^(#{1,4})\s+(.+?)\s*#*$/);
    if (heading) {
      flushParagraph();
      closeList();
      // Content may not use H1 — the page title is the only H1.
      const level = Math.min(3, Math.max(2, heading[1].length === 1 ? 2 : heading[1].length));
      html.push(`<h${level}>${inline(heading[2].trim())}</h${level}>`);
      continue;
    }

    if (/^(---|\*\*\*|___)\s*$/.test(line)) {
      flushParagraph();
      closeList();
      html.push("<hr />");
      continue;
    }

    const bullet = line.match(/^\s*[-*+]\s+(.+)$/);
    if (bullet) {
      flushParagraph();
      if (listType !== "ul") {
        closeList();
        html.push("<ul>");
        listType = "ul";
      }
      html.push(`<li>${inline(bullet[1].trim())}</li>`);
      continue;
    }

    const numbered = line.match(/^\s*\d+[.)]\s+(.+)$/);
    if (numbered) {
      flushParagraph();
      if (listType !== "ol") {
        closeList();
        html.push("<ol>");
        listType = "ol";
      }
      html.push(`<li>${inline(numbered[1].trim())}</li>`);
      continue;
    }

    const quote = line.match(/^\s*>\s?(.+)$/);
    if (quote) {
      flushParagraph();
      closeList();
      html.push(`<blockquote><p>${inline(quote[1].trim())}</p></blockquote>`);
      continue;
    }

    closeList();
    paragraph.push(line.trim());
  }

  flushParagraph();
  closeList();
  return html.join("\n");
}
