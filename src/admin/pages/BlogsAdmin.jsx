import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BookOpen, ExternalLink, Pencil, Plus, Trash2, EyeOff, Clock, FileText } from "lucide-react";
import { api, mediaUrl } from "../../lib/api";
import { notifyPortfolioUpdated } from "../../lib/sync";
import { readingTimeLabel, wordCount } from "../../lib/blogRules";
import EmptyState from "../components/EmptyState";
import { ConfirmDialog } from "../components/Modal";
import { PageLoader } from "../components/Loader";
import { useToast } from "../components/Toast";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

function statusBadge(status) {
  if (status === "published") return { className: "adm-badge-success", label: "Published" };
  if (status === "scheduled") return { className: "adm-badge-warning", label: "Scheduled" };
  return { className: "adm-badge-neutral", label: "Draft" };
}

export default function BlogsAdmin() {
  const toast = useToast();
  const navigate = useNavigate();
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useDocumentTitle("Blogs");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api.get("/admin/blogs");
      setBlogs(data.blogs || []);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const counts = useMemo(() => ({
    all: blogs.length,
    published: blogs.filter((b) => b.status === "published").length,
    scheduled: blogs.filter((b) => b.status === "scheduled").length,
    draft: blogs.filter((b) => b.status === "draft").length,
  }), [blogs]);

  const visible = useMemo(
    () => (filter === "all" ? blogs : blogs.filter((b) => b.status === filter)),
    [blogs, filter],
  );

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/admin/blogs/${deleteTarget.id}`);
      setBlogs((current) => current.filter((b) => Number(b.id) !== Number(deleteTarget.id)));
      notifyPortfolioUpdated();
      toast.success("Blog deleted.");
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  }

  if (loading) return <PageLoader label="Loading your blogs…" />;

  if (error) {
    return (
      <div className="adm-error-card">
        <h2>We couldn't load your blogs</h2>
        <p>{error}</p>
        <button type="button" className="adm-btn adm-btn-primary" onClick={load}>Try again</button>
      </div>
    );
  }

  return (
    <div className="adm-page">
      <div className="adm-page-head">
        <div>
          <p className="adm-eyebrow">Portfolio content</p>
          <h1 className="adm-page-title">Blogs</h1>
          <p className="adm-page-sub">Write your own blogs, add images, or use the Blog Agent. Drafts stay private; publish when facts are checked.</p>
        </div>
        <div className="adm-page-actions">
          <Link to="/admin/blogs/new" className="adm-btn adm-btn-primary"><Plus size={16} /> Add blog</Link>
        </div>
      </div>

      <div className="adm-summary-strip">
        <div className="adm-summary-item"><span className="adm-summary-icon is-rose"><BookOpen size={18} /></span><div><strong>{counts.all}</strong><span>Total blogs</span></div></div>
        <div className="adm-summary-item"><span className="adm-summary-icon is-green"><ExternalLink size={18} /></span><div><strong>{counts.published}</strong><span>Published</span></div></div>
        <div className="adm-summary-item"><span className="adm-summary-icon is-gold"><Clock size={18} /></span><div><strong>{counts.scheduled}</strong><span>Scheduled</span></div></div>
        <div className="adm-summary-item"><span className="adm-summary-icon is-rose"><FileText size={18} /></span><div><strong>{counts.draft}</strong><span>Drafts</span></div></div>
      </div>

      <div className="adm-blog-filter" role="tablist" aria-label="Filter blogs">
        {["all", "published", "scheduled", "draft"].map((key) => (
          <button key={key} type="button" role="tab" aria-selected={filter === key} className={`adm-btn adm-btn-ghost adm-btn-sm ${filter === key ? "is-active" : ""}`} onClick={() => setFilter(key)}>
            {key === "all" ? "All" : key[0].toUpperCase() + key.slice(1)} ({counts[key]})
          </button>
        ))}
      </div>

      {visible.length ? (
        <div className="adm-blog-list">
          {visible.map((blog) => {
            const badge = statusBadge(blog.status);
            return (
              <article className="adm-blog-list-item" key={blog.id}>
                <div className="adm-blog-list-media">
                  {blog.coverImage ? (
                    <img src={mediaUrl(blog.coverImage)} alt={blog.imageAlt || blog.title} loading="lazy" onError={(e) => { e.currentTarget.src = "/img/blog-placeholder.svg"; }} />
                  ) : (
                    <span className="adm-blog-list-noimg" aria-hidden="true">{(blog.title || "B").trim().charAt(0).toUpperCase()}</span>
                  )}
                </div>
                <div className="adm-blog-list-body">
                  <div className="adm-blog-list-meta">
                    <span className={`adm-badge ${badge.className}`}>{badge.label}</span>
                    {blog.noindex ? <span className="adm-badge adm-badge-neutral"><EyeOff size={11} /> Hidden from Google</span> : null}
                    {blog.category ? <span className="adm-badge adm-badge-neutral">{blog.category}</span> : null}
                    {blog.factsChecked ? <span className="adm-badge adm-badge-success">Facts checked</span> : null}
                  </div>
                  <h3>{blog.title || "(untitled)"}</h3>
                  <p className="adm-help">/blog/{blog.slug}</p>
                  {blog.excerpt ? <p className="adm-blog-list-excerpt">{blog.excerpt}</p> : null}
                  <p className="adm-help">
                    {wordCount(blog.content)} words · {readingTimeLabel(blog.content)}
                    {blog.publishedAt ? ` · Published ${new Date(blog.publishedAt).toLocaleDateString()}` : ""}
                    {blog.updatedAt ? ` · Updated ${new Date(blog.updatedAt).toLocaleDateString()}` : ""}
                    {blog.scheduledAt && blog.status === "scheduled" ? ` · Scheduled ${new Date(blog.scheduledAt).toLocaleString()}` : ""}
                  </p>
                </div>
                <div className="adm-blog-list-actions">
                  {blog.status === "published" ? (
                    <a className="adm-btn-icon" href={`/blog/${blog.slug}`} target="_blank" rel="noreferrer" aria-label={`View ${blog.title}`}><ExternalLink size={15} /></a>
                  ) : null}
                  <button type="button" className="adm-btn-icon" onClick={() => navigate(`/admin/blogs/${blog.id}`)} aria-label={`Edit ${blog.title}`}><Pencil size={15} /></button>
                  <button type="button" className="adm-btn-icon adm-btn-icon-danger" onClick={() => setDeleteTarget(blog)} aria-label={`Delete ${blog.title}`}><Trash2 size={15} /></button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={BookOpen}
          title={filter === "all" ? "No blogs yet" : `No ${filter} blogs`}
          message={filter === "all" ? "Add your first blog. Choose your own topic — nothing is added automatically." : "No blogs with this status."}
          action={filter === "all" ? <Link to="/admin/blogs/new" className="adm-btn adm-btn-primary"><Plus size={16} /> Add blog</Link> : undefined}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this blog?"
        message={deleteTarget ? `“${deleteTarget.title}” and its uploaded cover image will be removed. This cannot be undone.` : ""}
        confirmLabel={deleting ? "Deleting…" : "Delete blog"}
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
