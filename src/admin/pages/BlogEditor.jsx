import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Bold,
  Heading2,
  Heading3,
  ImagePlus,
  Link2,
  List,
  ListOrdered,
  Loader2,
  Save,
  Send,
  Wand2,
} from "lucide-react";
import { api } from "../../lib/api";
import { notifyPortfolioUpdated } from "../../lib/sync";
import {
  BLOG_CATEGORIES,
  BLOG_LANGUAGES,
  BLOG_LIMITS,
  BLOG_STATUSES,
  BLOG_IMAGE_RULES,
  blogSeoChecklist,
  buildSlug,
  canonicalUrlFor,
  readingTimeLabel,
  slugify,
  wordCount,
} from "../../lib/blogRules";
import { renderMarkdown } from "../../lib/markdown";
import { Field, Switch } from "../components/Field";
import BlogImageField from "../components/BlogImageField";
import BlogAgentPanel from "../../../bloger-agent/BlogAgentPanel";
import { ConfirmDialog } from "../components/Modal";
import { useToast } from "../components/Toast";
import { PageLoader } from "../components/Loader";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { useBlogAgent } from "../../../bloger-agent/useBlogAgent";

const emptyForm = {
  title: "",
  slug: "",
  metaTitle: "",
  metaDescription: "",
  excerpt: "",
  content: "",
  coverImage: "",
  imageAlt: "",
  category: BLOG_CATEGORIES[0],
  tags: [],
  focusKeyword: "",
  experienceNotes: ["", "", ""],
  targetReader: "",
  language: "English",
  faqs: [],
  internalLinks: [],
  factsToCheck: [],
  status: "draft",
  scheduledAt: "",
  factsChecked: false,
  noindex: false,
  authorName: "",
};

function toLocalInput(iso) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function RegenButton({ field, agent, label = "Regenerate" }) {
  const busy = agent.busy === `field:${field}`;
  return (
    <button
      type="button"
      className="adm-btn adm-btn-ghost adm-btn-sm adm-blog-regen"
      onClick={() => agent.regenerate(field)}
      disabled={!agent.configured || Boolean(agent.busy)}
      title={agent.configured ? `Regenerate ${field}` : "Blog Agent AI not configured"}
    >
      {busy ? <Loader2 className="adm-spin" size={13} /> : <Wand2 size={13} />}
      {label}
    </button>
  );
}

function counterClass(len, min, max) {
  const ok = (min === undefined || len >= min) && (max === undefined || len <= max);
  return `adm-counter ${ok ? "is-ok" : "is-warn"}`;
}

/** Markdown content editor with insert toolbar + image insert + preview. */
function ContentEditor({ value, onChange, disabled, onInsertImage }) {
  const ref = useRef(null);
  const [preview, setPreview] = useState(false);

  function insert(before, after = "", placeholder = "") {
    const el = ref.current;
    if (!el) return;
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const selected = value.slice(start, end) || placeholder;
    const next = value.slice(0, start) + before + selected + after + value.slice(end);
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      el.selectionStart = start + before.length;
      el.selectionEnd = start + before.length + selected.length;
    });
  }

  return (
    <div className="adm-blog-content-editor">
      <div className="adm-blog-toolbar" role="toolbar" aria-label="Content formatting">
        <button type="button" className="adm-btn-icon" onClick={() => insert("## ", "", "Heading")} title="Heading H2" disabled={disabled}><Heading2 size={15} /></button>
        <button type="button" className="adm-btn-icon" onClick={() => insert("### ", "", "Sub-heading")} title="Sub-heading H3" disabled={disabled}><Heading3 size={15} /></button>
        <button type="button" className="adm-btn-icon" onClick={() => insert("**", "**", "bold")} title="Bold" disabled={disabled}><Bold size={15} /></button>
        <button type="button" className="adm-btn-icon" onClick={() => insert("- ", "", "item")} title="Bullet list" disabled={disabled}><List size={15} /></button>
        <button type="button" className="adm-btn-icon" onClick={() => insert("1. ", "", "item")} title="Numbered list" disabled={disabled}><ListOrdered size={15} /></button>
        <button type="button" className="adm-btn-icon" onClick={() => insert("[", "](https://)", "link text")} title="Link" disabled={disabled}><Link2 size={15} /></button>
        <button type="button" className="adm-btn-icon" onClick={onInsertImage} title="Insert image" disabled={disabled}><ImagePlus size={15} /></button>
        <button type="button" className={`adm-btn adm-btn-ghost adm-btn-sm ${preview ? "is-active" : ""}`} onClick={() => setPreview((p) => !p)} disabled={disabled}>{preview ? "Edit" : "Preview"}</button>
      </div>
      {preview ? (
        <div className="adm-blog-preview pf-blog-post-text" dangerouslySetInnerHTML={{ __html: renderMarkdown(value) }} />
      ) : (
        <textarea
          ref={ref}
          className="adm-textarea adm-blog-textarea"
          rows={18}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={"Write in markdown. Start with a short intro containing the focus keyword.\n\n## Section heading (H2)\n\n...\n\n### Sub-heading (H3)\n\n...\n\nEnd with a short conclusion. 800–1500 words."}
          disabled={disabled}
          maxLength={200000}
        />
      )}
    </div>
  );
}

export default function BlogEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const editingId = id ? Number(id) : null;
  const isNew = !editingId;

  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [publishTarget, setPublishTarget] = useState(null); // confirm publish
  const [siteUrl, setSiteUrl] = useState("");
  const [allBlogs, setAllBlogs] = useState([]);
  const [slugTouched, setSlugTouched] = useState(false);
  const [showImageRules, setShowImageRules] = useState(false);

  const agent = useBlogAgent(form, setForm);
  const contentInsertRef = useRef(null);

  useDocumentTitle(isNew ? "New blog" : `Edit: ${form.title || "Blog"}`);

  useEffect(() => {
    api.get("/admin/bootstrap").then((data) => setSiteUrl(data?.profile?.siteUrl || "")).catch(() => {});
    api.get("/admin/blogs").then((data) => setAllBlogs(data.blogs || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (isNew) { setForm((p) => ({ ...p, authorName: p.authorName || "" })); return; }
    let active = true;
    setLoading(true);
    api.get(`/admin/blogs/${editingId}`)
      .then((data) => {
        if (!active || !data?.blog) return;
        const b = data.blog;
        setEditing(b);
        setForm({
          ...emptyForm,
          ...b,
          experienceNotes: b.experienceNotes?.length ? [...b.experienceNotes] : ["", "", ""],
          tags: b.tags || [],
          faqs: b.faqs || [],
          internalLinks: b.internalLinks || [],
          factsToCheck: b.factsToCheck || [],
          scheduledAt: toLocalInput(b.scheduledAt),
        });
        setSlugTouched(true);
      })
      .catch((err) => toast.error(err.message))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [editingId, isNew, toast]);

  const update = useCallback((field, value) => {
    setForm((current) => {
      const next = { ...current, [field]: value };
      // Auto-suggest slug from title/focus keyword until user edits slug.
      if ((field === "title" || field === "focusKeyword") && !slugTouched) {
        next.slug = buildSlug(next.focusKeyword || next.title);
      }
      return next;
    });
  }, [slugTouched]);

  // --- derived -----------------------------------------------------------
  const publishedSlugs = useMemo(
    () => allBlogs.filter((b) => b.status === "published" || b.status === "scheduled").map((b) => b.slug),
    [allBlogs],
  );
  const slugTaken = useMemo(
    () => allBlogs.some((b) => b.slug === form.slug && Number(b.id) !== Number(editingId)),
    [allBlogs, form.slug, editingId],
  );
  const words = wordCount(form.content);
  const canonicalUrl = canonicalUrlFor(siteUrl || (typeof window !== "undefined" ? window.location.origin : ""), form.slug);
  const slugLocked = Boolean(editing?.publishedAt) || editing?.status === "published";

  const checklist = useMemo(
    () => blogSeoChecklist(form, { publishedSlugs, slugTaken }),
    [form, publishedSlugs, slugTaken],
  );

  const canPublish = Boolean(form.factsChecked && form.title.trim() && form.slug.trim() && !slugTaken);
  const factsUnchecked = (form.factsToCheck || []).filter((f) => !(typeof f === "string" ? false : f.checked)).length;

  // --- payload -----------------------------------------------------------
  function buildPayload(statusOverride) {
    const status = statusOverride || form.status;
    return {
      title: form.title.trim(),
      slug: slugify(form.slug),
      metaTitle: form.metaTitle.trim(),
      metaDescription: form.metaDescription.trim(),
      excerpt: form.excerpt.trim(),
      content: form.content,
      coverImage: form.coverImage.trim(),
      imageAlt: form.imageAlt.trim(),
      category: form.category.trim(),
      tags: form.tags.map((t) => t.trim().toLowerCase()).filter(Boolean).slice(0, 6),
      focusKeyword: form.focusKeyword.trim(),
      experienceNotes: form.experienceNotes.map((n) => n.trim()).filter(Boolean).slice(0, 5),
      targetReader: form.targetReader.trim(),
      language: form.language,
      faqs: form.faqs.filter((f) => f.question.trim() && f.answer.trim()).slice(0, 5),
      internalLinks: form.internalLinks.filter((l) => l.href.trim().startsWith("/blog/")).slice(0, 3),
      factsToCheck: form.factsToCheck.filter((f) => (typeof f === "string" ? f.trim() : f.text.trim())).slice(0, 60),
      status,
      scheduledAt: status === "scheduled" && form.scheduledAt ? new Date(form.scheduledAt).toISOString() : "",
      factsChecked: form.factsChecked,
      noindex: form.noindex,
      authorName: form.authorName.trim(),
    };
  }

  async function persist(statusOverride) {
    if (!form.title.trim()) { toast.error("Title is required."); return null; }
    if (!form.slug.trim()) { toast.error("Slug is required."); return null; }
    setSaving(true);
    try {
      const payload = buildPayload(statusOverride);
      const data = isNew
        ? await api.post("/admin/blogs", payload)
        : await api.put(`/admin/blogs/${editingId}`, payload);
      notifyPortfolioUpdated();
      setEditing(data.blog);
      setAllBlogs((current) => {
        const rest = current.filter((b) => Number(b.id) !== Number(data.blog.id));
        return [data.blog, ...rest];
      });
      toast.success(statusOverride === "published" ? "Blog published." : isNew ? "Draft saved." : "Saved.");
      if (isNew) navigate(`/admin/blogs/${data.blog.id}`, { replace: true });
      return data.blog;
    } catch (err) {
      toast.error(err.message);
      return null;
    } finally {
      setSaving(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    persist(form.status);
  }

  function requestPublish() {
    if (!canPublish) { toast.error("Tick “Facts Checked” and add title + unique slug first."); return; }
    if (form.noindex) { toast.info?.("Hidden from Google is on; it will be live on site but not indexed."); }
    setPublishTarget(true);
  }

  async function confirmPublish() {
    setPublishTarget(null);
    const saved = await persist("published");
    if (saved) setForm((p) => ({ ...p, status: "published" }));
  }

  async function unpublish() {
    const saved = await persist("draft");
    if (saved) setForm((p) => ({ ...p, status: "draft" }));
  }

  // content image insert
  contentInsertRef.current = () => {
    const url = window.prompt("Image link (https://… or /uploads/…):", "https://");
    if (!url) return;
    const alt = window.prompt("Alt text (1 short sentence describing the image):", "") || "";
    const snippet = `\n\n![${alt}](${url.trim()})\n\n`;
    setForm((p) => ({ ...p, content: (p.content || "") + snippet }));
  };

  if (loading) return <PageLoader label="Loading blog…" />;

  return (
    <div className="adm-page adm-blog-editor">
      <div className="adm-page-head">
        <div>
          <Link to="/admin/blogs" className="adm-btn adm-btn-ghost adm-btn-sm"><ArrowLeft size={14} /> All blogs</Link>
          <h1 className="adm-page-title">{isNew ? "New blog" : "Edit blog"}</h1>
          <p className="adm-page-sub">Add everything yourself, or use the Blog Agent. Only image links are stored. First-card topic: add it here when you're ready.</p>
        </div>
        <div className="adm-page-actions">
          {editing?.status === "published" ? (
            <span className="adm-badge adm-badge-success">Published</span>
          ) : editing?.status === "scheduled" ? (
            <span className="adm-badge adm-badge-warning">Scheduled</span>
          ) : (
            <span className="adm-badge adm-badge-neutral">Draft</span>
          )}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="adm-blog-editor-grid">
        <div className="adm-blog-editor-main">
          {/* Blog Agent */}
          <BlogAgentPanel agent={agent} />

          {/* Part 2: fields you fill */}
          <section className="adm-card adm-blog-section">
            <h2 className="adm-section-title">Your inputs</h2>

            <Field label="1. Focus Keyword" htmlFor="blog-focus-keyword" required hint="The main line readers type in Google. 2–5 words. One per blog. Think like the reader." error={form.focusKeyword && wordCount(form.focusKeyword) > BLOG_LIMITS.focusKeywordWordsMax ? "Keep it 2–5 words." : undefined}>
              <input id="blog-focus-keyword" className="adm-input" value={form.focusKeyword} onChange={(e) => update("focusKeyword", e.target.value)} placeholder="e.g. how to make portfolio website" maxLength={120} />
            </Field>

            <div className="adm-field adm-field-full">
              <span className="adm-label">2. My Experience Notes <span className="adm-required">*</span></span>
              <p className="adm-help">Your own true experience. 3–5 short points. The agent adds these in at least 2 places; it never invents experiences. Write only true things.</p>
              {form.experienceNotes.map((note, index) => (
                <div className="adm-blog-note-row" key={index}>
                  <input
                    className="adm-input"
                    value={note}
                    onChange={(e) => {
                      const next = [...form.experienceNotes];
                      next[index] = e.target.value;
                      update("experienceNotes", next);
                    }}
                    placeholder={`Experience ${index + 1}, e.g. My first portfolio took 3 days on plain HTML.`}
                    maxLength={400}
                  />
                  <button type="button" className="adm-btn-icon" onClick={() => update("experienceNotes", form.experienceNotes.filter((_, i) => i !== index))} aria-label="Remove note">×</button>
                </div>
              ))}
              {form.experienceNotes.length < BLOG_LIMITS.experienceNotesMax ? (
                <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm" onClick={() => update("experienceNotes", [...form.experienceNotes, ""])}>+ Add point</button>
              ) : null}
            </div>

            <Field label="3. Target Reader" htmlFor="blog-target-reader" hint="1 line. Who is this blog for?" >
              <input id="blog-target-reader" className="adm-input" value={form.targetReader} onChange={(e) => update("targetReader", e.target.value)} placeholder="e.g. Beginners who know basic HTML and want their first portfolio" maxLength={400} />
            </Field>

            <div className="adm-form-grid">
              <Field label="4. Language" htmlFor="blog-language" hint="One language per blog; don't mix two.">
                <select id="blog-language" className="adm-input" value={form.language} onChange={(e) => update("language", e.target.value)}>
                  {BLOG_LANGUAGES.map((lang) => <option key={lang} value={lang}>{lang}</option>)}
                </select>
              </Field>
              <Field label="10. Category" htmlFor="blog-category" required hint="Exactly one, from the fixed list.">
                <select id="blog-category" className="adm-input" value={form.category} onChange={(e) => update("category", e.target.value)} required>
                  {BLOG_CATEGORIES.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
                </select>
              </Field>
            </div>
          </section>

          {/* Part 3: fields AI fills, you check */}
          <section className="adm-card adm-blog-section">
            <h2 className="adm-section-title">Title &amp; SEO <span className="adm-help">(AI can fill these; you check)</span></h2>

            <Field label="5. Title" htmlFor="blog-title" required hint={`${form.title.length} / 40–65 chars. Include focus keyword. Clear & honest, no clickbait. Only one H1.`}>
              <div className="adm-blog-input-row">
                <input id="blog-title" className="adm-input" value={form.title} onChange={(e) => update("title", e.target.value)} maxLength={200} placeholder="e.g. How to Make a Portfolio Website That Gets You Noticed" required />
                <span className={counterClass(form.title.length, BLOG_LIMITS.titleMin, BLOG_LIMITS.titleMax)}>{form.title.length}</span>
                <RegenButton field="title" agent={agent} />
              </div>
            </Field>

            <Field label="6. Slug" htmlFor="blog-slug" required hint={slugLocked ? "Locked after publishing; changing breaks old links." : "Small letters, numbers, hyphens. 3–6 words. Include keyword. Unique. Never change after publishing."} error={slugTaken ? "Another blog already uses this slug." : undefined}>
              <div className="adm-blog-input-row">
                <input
                  id="blog-slug"
                  className="adm-input"
                  value={form.slug}
                  onChange={(e) => { setSlugTouched(true); update("slug", slugify(e.target.value)); }}
                  disabled={slugLocked}
                  maxLength={120}
                  placeholder="make-portfolio-website"
                  required
                />
                <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm" onClick={() => update("slug", buildSlug(form.focusKeyword || form.title))} disabled={slugLocked}>Suggest</button>
                <RegenButton field="slug" agent={agent} />
              </div>
            </Field>

            <Field label="7. Meta Title" htmlFor="blog-meta-title" hint={`${form.metaTitle.length} / max 60. Keyword near start. Format: Blog Title | Author. Shows in Google + browser tab.`}>
              <div className="adm-blog-input-row">
                <input id="blog-meta-title" className="adm-input" value={form.metaTitle} onChange={(e) => update("metaTitle", e.target.value)} maxLength={120} placeholder={`${form.title || "Blog Title"} | ${form.authorName || "Your Name"}`} />
                <span className={counterClass(form.metaTitle.length, 1, BLOG_LIMITS.metaTitleMax)}>{form.metaTitle.length}</span>
                <RegenButton field="metaTitle" agent={agent} />
              </div>
            </Field>

            <Field label="8. Meta Description" htmlFor="blog-meta-description" hint={`${form.metaDescription.length} / 140–160. Use keyword once. Say what reader gets. Own description, never copied. Also used for share previews.`}>
              <div className="adm-blog-input-row adm-blog-input-row-top">
                <textarea id="blog-meta-description" className="adm-textarea" rows={3} value={form.metaDescription} onChange={(e) => update("metaDescription", e.target.value)} maxLength={320} />
                <span className={counterClass(form.metaDescription.length, BLOG_LIMITS.metaDescriptionMin, BLOG_LIMITS.metaDescriptionMax)}>{form.metaDescription.length}</span>
                <RegenButton field="metaDescription" agent={agent} />
              </div>
            </Field>

            <Field label="9. Excerpt (Short Summary)" htmlFor="blog-excerpt" hint={`${form.excerpt.length} / max 200. Shown on the blog list card.`}>
              <div className="adm-blog-input-row adm-blog-input-row-top">
                <textarea id="blog-excerpt" className="adm-textarea" rows={2} value={form.excerpt} onChange={(e) => update("excerpt", e.target.value)} maxLength={400} />
                <span className={counterClass(form.excerpt.length, 1, BLOG_LIMITS.excerptMax)}>{form.excerpt.length}</span>
                <RegenButton field="excerpt" agent={agent} />
              </div>
            </Field>

            <Field label="11. Tags" htmlFor="blog-tags" hint="3–6 tags, 1–3 words each, small letters. Reuse old tags. Comma separated.">
              <div className="adm-blog-input-row">
                <input id="blog-tags" className="adm-input" value={form.tags.join(", ")} onChange={(e) => update("tags", e.target.value.split(",").map((t) => t.trim()).filter(Boolean))} placeholder="portfolio, html, css, career, beginners" />
                <RegenButton field="tags" agent={agent} />
              </div>
            </Field>
          </section>

          {/* Cover image + alt (12, 13) */}
          <section className="adm-card adm-blog-section">
            <h2 className="adm-section-title">12/13. Cover Image &amp; Alt Text</h2>
            <BlogImageField
              value={form.coverImage}
              onChange={(v) => update("coverImage", v)}
              alt={form.imageAlt}
              onAltChange={(v) => update("imageAlt", v)}
              label="Cover image"
              hint="Best 1200 × 630 px, under 300 KB. Uploaded images are stored in image storage; only the link is saved."
            />
            <div className="adm-blog-alt-regen"><RegenButton field="imageAlt" agent={agent} label="Regenerate alt text" /></div>
            <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm" onClick={() => setShowImageRules((s) => !s)}>Image rules</button>
            {showImageRules ? (
              <ul className="adm-help adm-blog-image-rules">
                {BLOG_IMAGE_RULES.map((rule) => <li key={rule}>{rule}</li>)}
              </ul>
            ) : null}
            <p className="adm-help">Only your own photos or free sites (Unsplash, Pexels, Pixabay). If a linked image is removed elsewhere, a placeholder is shown. Cover image upload is recommended for share previews.</p>
          </section>

          {/* Content (14, 15) */}
          <section className="adm-card adm-blog-section">
            <div className="adm-blog-section-head">
              <h2 className="adm-section-title">14. Blog Content</h2>
              <RegenButton field="content" agent={agent} />
            </div>
            <ContentEditor value={form.content} onChange={(v) => update("content", v)} onInsertImage={() => contentInsertRef.current?.()} />
            <p className="adm-help">
              <strong>{words} words</strong> (800–1500) · <strong>{readingTimeLabel(form.content)}</strong> ·{" "}
              {(() => { const h = (form.content.match(/^#{2,3}\s/gm) || []).length; return `${h} heading${h === 1 ? "" : "s"}`; })()}
              {" "}· markdown: ## H2, ### H3 (no H1 inside; H2→H3; 5–8 H2; keyword in one H2). Short intro + conclusion; short paragraphs; bullets where helpful; include experience in ≥2 places. Every image needs alt text. Internal links only to published blogs. Numbered facts go in “Facts to Check”.
            </p>
          </section>

          {/* FAQs (16) */}
          <section className="adm-card adm-blog-section">
            <div className="adm-blog-section-head">
              <h2 className="adm-section-title">16. FAQs <span className="adm-help">3–5 questions, answers 2–4 lines, match the blog</span></h2>
              <RegenButton field="faqs" agent={agent} />
            </div>
            {form.faqs.map((faq, index) => (
              <div className="adm-blog-faq-row" key={index}>
                <input className="adm-input" value={faq.question} placeholder="Question (real question people ask)" onChange={(e) => { const next = [...form.faqs]; next[index] = { ...faq, question: e.target.value }; update("faqs", next); }} maxLength={300} />
                <textarea className="adm-textarea" rows={2} value={faq.answer} placeholder="Answer (2–4 lines, matches the blog)" onChange={(e) => { const next = [...form.faqs]; next[index] = { ...faq, answer: e.target.value }; update("faqs", next); }} maxLength={1500} />
                <button type="button" className="adm-btn-icon adm-btn-icon-danger" onClick={() => update("faqs", form.faqs.filter((_, i) => i !== index))} aria-label="Remove FAQ">×</button>
              </div>
            ))}
            {form.faqs.length < BLOG_LIMITS.faqsMax ? (
              <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm" onClick={() => update("faqs", [...form.faqs, { question: "", answer: "" }])}>+ Add FAQ</button>
            ) : null}
          </section>

          {/* Internal links (17) */}
          <section className="adm-card adm-blog-section">
            <div className="adm-blog-section-head">
              <h2 className="adm-section-title">17. Internal Links <span className="adm-help">2–3 links to your own published blogs; never invent; check each opens</span></h2>
              <RegenButton field="internalLinks" agent={agent} />
            </div>
            {form.internalLinks.map((link, index) => (
              <div className="adm-blog-link-row" key={index}>
                <input className="adm-input" value={link.label} placeholder="Link text" onChange={(e) => { const next = [...form.internalLinks]; next[index] = { ...link, label: e.target.value }; update("internalLinks", next); }} maxLength={120} />
                <input className="adm-input" value={link.href} placeholder="/blog/other-post" onChange={(e) => { const next = [...form.internalLinks]; next[index] = { ...link, href: e.target.value }; update("internalLinks", next); }} maxLength={300} />
                <button type="button" className="adm-btn-icon adm-btn-icon-danger" onClick={() => update("internalLinks", form.internalLinks.filter((_, i) => i !== index))} aria-label="Remove link">×</button>
              </div>
            ))}
            {form.internalLinks.length < BLOG_LIMITS.internalLinksMax ? (
              <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm" onClick={() => update("internalLinks", [...form.internalLinks, { label: "", href: "" }])}>+ Add link</button>
            ) : null}
            {publishedSlugs.length ? (
              <p className="adm-help">Available published blogs: {publishedSlugs.filter((s) => s !== form.slug).map((s) => `/blog/${s}`).join(", ") || "—"}</p>
            ) : <p className="adm-help">No published blogs yet to link to.</p>}
          </section>

          {/* Facts to check (18) */}
          <section className="adm-card adm-blog-section">
            <div className="adm-blog-section-head">
              <h2 className="adm-section-title">18. Facts to Check <span className="adm-help">Every number, name, date, measurement, fact. Tick each after verifying. Wrong → fix or delete.</span></h2>
              <RegenButton field="factsToCheck" agent={agent} label="Regenerate" />
            </div>
            {form.factsToCheck.length === 0 ? <p className="adm-help">No facts listed yet. Add every number/fact or run Check My Blog.</p> : null}
            {form.factsToCheck.map((fact, index) => {
              const f = typeof fact === "string" ? { text: fact, checked: false } : fact;
              return (
                <label className="adm-blog-fact-row" key={index}>
                  <input type="checkbox" checked={Boolean(f.checked)} onChange={(e) => { const next = [...form.factsToCheck]; next[index] = { text: f.text, checked: e.target.checked }; update("factsToCheck", next); }} />
                  <input className="adm-input" value={f.text} placeholder="e.g. My first portfolio took 3 days." onChange={(e) => { const next = [...form.factsToCheck]; next[index] = { text: e.target.value, checked: f.checked }; update("factsToCheck", next); }} maxLength={400} />
                  <button type="button" className="adm-btn-icon adm-btn-icon-danger" onClick={(e) => { e.preventDefault(); update("factsToCheck", form.factsToCheck.filter((_, i) => i !== index)); }} aria-label="Remove fact">×</button>
                </label>
              );
            })}
            <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm" onClick={() => update("factsToCheck", [...form.factsToCheck, { text: "", checked: false }])}>+ Add fact</button>
            {factsUnchecked > 0 ? <p className="adm-help">{factsUnchecked} fact{factsUnchecked === 1 ? "" : "s"} still unchecked.</p> : null}
          </section>
        </div>

        {/* ---- Sidebar ---- */}
        <aside className="adm-blog-editor-side">
          {/* SEO score checklist (Part 6) */}
          <section className="adm-card adm-blog-section adm-blog-seo">
            <h2 className="adm-section-title">Checklist before publishing</h2>
            <div className="adm-blog-seo-score"><strong>{checklist.okCount}</strong> / {checklist.total} green</div>
            <ul className="adm-blog-checklist">
              {checklist.checks.map((check) => (
                <li key={check.id} className={check.ok ? "is-ok" : "is-todo"}>
                  <span aria-hidden="true">{check.ok ? "✓" : "○"}</span> {check.label}
                </li>
              ))}
            </ul>
            <p className="adm-help">Every point should be green. Size rules: title 40–65; meta title ≤60; meta description 140–160; excerpt ≤200; slug 3–6 small-letter words; 800+ words; H2→H3; cover + alt; 2–3 internal links; 3–5 FAQs; experience; facts checked.</p>
          </section>

          {/* Part 3B publish controls + automatic fields */}
          <section className="adm-card adm-blog-section">
            <h2 className="adm-section-title">19–25. Publish controls</h2>

            <Field label="19. Status" htmlFor="blog-status">
              <select id="blog-status" className="adm-input" value={form.status} onChange={(e) => update("status", e.target.value)}>
                {BLOG_STATUSES.map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}
              </select>
            </Field>
            <p className="adm-help">
              Draft: only you see it (default). Scheduled: publishes by itself at the date/time you choose. Published: live.{" "}
              <strong>Anything the Agent writes is saved as Draft; AI never publishes.</strong>
            </p>

            {form.status === "scheduled" ? (
              <Field label="Publish date & time" htmlFor="blog-scheduled" required hint="Scheduled posts publish automatically at this time (once Facts Checked).">
                <input id="blog-scheduled" className="adm-input" type="datetime-local" value={form.scheduledAt} onChange={(e) => update("scheduledAt", e.target.value)} required />
              </Field>
            ) : null}

            {/* Field 20: publish locked until facts checked */}
            <div className="adm-field adm-field-full">
              <Switch
                id="blog-facts-checked"
                checked={form.factsChecked}
                onChange={(v) => update("factsChecked", v)}
                label="20. Facts Checked — I verified every number/fact and read the full blog once."
                description="The Publish button stays locked until this is ticked."
              />
            </div>

            {/* Field 21 */}
            <div className="adm-field adm-field-full">
              <Switch
                id="blog-noindex"
                checked={form.noindex}
                onChange={(v) => update("noindex", v)}
                label="21. Hide from Google (noindex)"
                description="On: stays on the site, not in Google search. Off by default."
              />
            </div>

            {/* Field 22 */}
            <Field label="22. Author Name" htmlFor="blog-author" hint="Automatic (your name); editable. Shown on the blog + author box at the end.">
              <input id="blog-author" className="adm-input" value={form.authorName} onChange={(e) => update("authorName", e.target.value)} maxLength={120} />
            </Field>

            {/* Automatic fields 23-25 */}
            <div className="adm-blog-auto">
              <p><strong>23. Publish date:</strong> {editing?.publishedAt ? new Date(editing.publishedAt).toLocaleString() : "Set on publish"}</p>
              <p><strong>23. Updated date:</strong> {editing?.updatedAt ? new Date(editing.updatedAt).toLocaleString() : "—"} <span className="adm-help">changes on every edit of a published blog</span></p>
              <p><strong>24. Reading time:</strong> {readingTimeLabel(form.content)} <span className="adm-help">words ÷ 200</span></p>
              <p><strong>25. Canonical URL:</strong> <code>{canonicalUrl}</code> <span className="adm-help">always this blog's own link</span></p>
            </div>

            <div className="adm-blog-publish">
              <button type="submit" className="adm-btn adm-btn-ghost" disabled={saving}>{saving ? "Saving…" : "Save"}</button>
              {form.status === "published" ? (
                <button type="button" className="adm-btn adm-btn-ghost" onClick={unpublish} disabled={saving}>Unpublish → Draft</button>
              ) : (
                <button type="button" className="adm-btn adm-btn-primary" onClick={requestPublish} disabled={saving || !canPublish} title={!canPublish ? "Tick Facts Checked + add title + unique slug" : "Publish"}>
                  <Send size={15} /> Publish
                </button>
              )}
            </div>
            {!canPublish ? <p className="adm-help">Publish locked: tick <strong>Facts Checked</strong>, add title + unique slug.</p> : null}
          </section>

          {/* Post-publish checks (Part 7) */}
          <section className="adm-card adm-blog-section">
            <h2 className="adm-section-title">After publishing</h2>
            <ul className="adm-help adm-blog-after-publish">
              <li>View Page Source: blog text visible (not just “Loading…”); correct title; canonical = own link; noindex if set.</li>
              <li>Blog listed in <a href="/sitemap.xml" target="_blank" rel="noreferrer">sitemap.xml</a>.</li>
              <li>Share preview (WhatsApp/LinkedIn): title, description + cover image.</li>
              <li>Google Search Console → URL Inspection → Request Indexing.</li>
              <li>Open every internal link once.</li>
            </ul>
          </section>
        </aside>
      </form>

      <ConfirmDialog
        open={Boolean(publishTarget)}
        title="Publish this blog?"
        message="Publishing makes it live for everyone. Facts Checked is ticked. Remember: slug is locked after publishing, and every number/fact must be true."
        confirmLabel={saving ? "Publishing…" : "Publish"}
        tone="primary"
        loading={saving}
        onConfirm={confirmPublish}
        onClose={() => setPublishTarget(null)}
      />
    </div>
  );
}
