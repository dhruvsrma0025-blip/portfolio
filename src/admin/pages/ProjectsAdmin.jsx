import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Eye,
  ExternalLink,
  FolderKanban,
  CodeXml,
  Image as ImageIcon,
  Layers3,
  Pencil,
  Plus,
  Star,
  Trash2,
} from "lucide-react";
import { api, mediaUrl } from "../../lib/api";
import { truncate } from "../../lib/format";
import { notifyPortfolioUpdated } from "../../lib/sync";
import EmptyState from "../components/EmptyState";
import { Field, Switch } from "../components/Field";
import ImageUpload from "../components/ImageUpload";
import { PageLoader } from "../components/Loader";
import { ConfirmDialog, Modal } from "../components/Modal";
import { useToast } from "../components/Toast";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

const emptyForm = {
  title: "",
  description: "",
  image: "",
  tag: "",
  technologies: "",
  githubUrl: "",
  liveUrl: "",
  featured: false,
  sortOrder: "",
};

export default function ProjectsAdmin() {
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [preview, setPreview] = useState(null);

  useDocumentTitle("Projects");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api.get("/admin/projects");
      setProjects(data.projects || []);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (loading) return;
    if (searchParams.get("new") === "1") {
      setEditing(null);
      setForm(emptyForm);
      setModalOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [loading, searchParams, setSearchParams]);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  }

  function openEdit(project) {
    setEditing(project);
    setForm({
      title: project.title,
      description: project.description || "",
      image: project.image || "",
      tag: project.tag || "",
      technologies: (project.technologies || []).join(", "),
      githubUrl: project.githubUrl || "",
      liveUrl: project.liveUrl || "",
      featured: Boolean(project.featured),
      sortOrder: project.sortOrder,
    });
    setModalOpen(true);
  }

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleSave(event) {
    event.preventDefault();
    if (!form.title.trim()) {
      toast.error("Project title is required.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        image: form.image,
        tag: form.tag.trim(),
        technologies: form.technologies
          .split(",")
          .map((tech) => tech.trim())
          .filter(Boolean),
        githubUrl: form.githubUrl.trim(),
        liveUrl: form.liveUrl.trim(),
        featured: form.featured,
        ...(form.sortOrder !== ""
          ? { sortOrder: Number(form.sortOrder) }
          : {}),
      };

      if (editing) {
        const data = await api.put(`/admin/projects/${editing.id}`, payload);
        setProjects((current) =>
          current.map((project) =>
            project.id === editing.id ? data.project : project,
          ),
        );
        toast.success("Project updated.");
      } else {
        const data = await api.post("/admin/projects", payload);
        setProjects((current) => [...current, data.project]);
        toast.success("Project added.");
      }

      notifyPortfolioUpdated();
      setModalOpen(false);
      setEditing(null);
      setForm(emptyForm);
    } catch (saveError) {
      toast.error(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/admin/projects/${deleteTarget.id}`);
      setProjects((current) =>
        current.filter((project) => project.id !== deleteTarget.id),
      );
      notifyPortfolioUpdated();
      toast.success("Project deleted.");
      setDeleteTarget(null);
    } catch (deleteError) {
      toast.error(deleteError.message);
    } finally {
      setDeleting(false);
    }
  }

  if (loading) return <PageLoader label="Loading your projects…" />;

  if (error) {
    return (
      <div className="adm-error-card">
        <h2>We couldn't load your projects</h2>
        <p>{error}</p>
        <button type="button" className="adm-btn adm-btn-primary" onClick={load}>
          Try again
        </button>
      </div>
    );
  }

  const featured = projects.filter((project) => project.featured).length;
  const withLive = projects.filter((project) => project.liveUrl).length;

  return (
    <div className="adm-page">
      <div className="adm-page-head">
        <div>
          <p className="adm-eyebrow">Portfolio content</p>
          <h1 className="adm-page-title">Projects</h1>
          <p className="adm-page-sub">
            Showcase your work with thumbnails, technology tags and live links.
          </p>
        </div>
        <div className="adm-page-actions">
          <button
            type="button"
            className="adm-btn adm-btn-primary"
            onClick={openCreate}
          >
            <Plus size={16} />
            Add project
          </button>
        </div>
      </div>

      <div className="adm-summary-strip">
        <div className="adm-summary-item">
          <span className="adm-summary-icon is-rose">
            <FolderKanban size={18} />
          </span>
          <div>
            <strong>{projects.length}</strong>
            <span>Total projects</span>
          </div>
        </div>
        <div className="adm-summary-item">
          <span className="adm-summary-icon is-gold">
            <Star size={18} />
          </span>
          <div>
            <strong>{featured}</strong>
            <span>Featured</span>
          </div>
        </div>
        <div className="adm-summary-item">
          <span className="adm-summary-icon is-green">
            <ExternalLink size={18} />
          </span>
          <div>
            <strong>{withLive}</strong>
            <span>With live demos</span>
          </div>
        </div>
      </div>

      {projects.length ? (
        <div className="adm-project-grid">
          {projects.map((project) => (
            <article className="adm-project-card" key={project.id}>
              <div className="adm-project-image">
                {project.image ? (
                  <img
                    src={mediaUrl(project.image)}
                    alt={project.title}
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <span className="adm-project-image-empty">
                    <ImageIcon size={28} />
                    No thumbnail
                  </span>
                )}
                {project.featured ? (
                  <span className="adm-project-featured">
                    <Star size={12} fill="currentColor" /> Featured
                  </span>
                ) : null}
                <button
                  type="button"
                  className="adm-project-preview-btn"
                  onClick={() => setPreview(project)}
                >
                  <Eye size={15} />
                  Preview
                </button>
              </div>

              <div className="adm-project-content">
                <div className="adm-project-title-row">
                  <h3>{project.title}</h3>
                  {project.tag ? (
                    <span className="adm-badge adm-badge-neutral">
                      {project.tag}
                    </span>
                  ) : null}
                </div>

                <p className="adm-project-description">
                  {project.description
                    ? truncate(project.description, 110)
                    : "No description added yet."}
                </p>

                {project.technologies?.length ? (
                  <div className="adm-tech-list">
                    {project.technologies.slice(0, 5).map((tech) => (
                      <span key={tech}>{tech}</span>
                    ))}
                    {project.technologies.length > 5 ? (
                      <span>+{project.technologies.length - 5}</span>
                    ) : null}
                  </div>
                ) : null}

                <div className="adm-project-footer">
                  <div className="adm-project-links">
                    {project.liveUrl ? (
                      <a
                        href={project.liveUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="adm-btn-icon"
                        aria-label={`Open live demo for ${project.title}`}
                      >
                        <ExternalLink size={15} />
                      </a>
                    ) : null}
                    {project.githubUrl ? (
                      <a
                        href={project.githubUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="adm-btn-icon"
                        aria-label={`Open GitHub repository for ${project.title}`}
                      >
                        <CodeXml size={15} />
                      </a>
                    ) : null}
                  </div>
                  <div className="adm-row-actions">
                    <button
                      type="button"
                      className="adm-btn-icon"
                      onClick={() => openEdit(project)}
                      aria-label={`Edit ${project.title}`}
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      className="adm-btn-icon adm-btn-icon-danger"
                      onClick={() => setDeleteTarget(project)}
                      aria-label={`Delete ${project.title}`}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={FolderKanban}
          title="No projects yet"
          message="Add your first project to start showing off your work."
          action={
            <button
              type="button"
              className="adm-btn adm-btn-primary"
              onClick={openCreate}
            >
              <Plus size={16} />
              Add project
            </button>
          }
        />
      )}

      <Modal
        open={modalOpen}
        onClose={() => {
          if (!saving) setModalOpen(false);
        }}
        title={editing ? "Edit project" : "Add a new project"}
        subtitle="Upload a thumbnail and add the links visitors can explore."
        size="lg"
        footer={
          <>
            <button
              type="button"
              className="adm-btn adm-btn-ghost"
              onClick={() => setModalOpen(false)}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="project-form"
              className="adm-btn adm-btn-primary"
              disabled={saving}
            >
              {saving ? "Saving…" : editing ? "Save changes" : "Add project"}
            </button>
          </>
        }
      >
        <form id="project-form" className="adm-form-grid" onSubmit={handleSave}>
          <Field
            label="Project title"
            htmlFor="project-title"
            required
            className="adm-field-full"
          >
            <input
              id="project-title"
              className="adm-input"
              value={form.title}
              onChange={(event) => update("title", event.target.value)}
              placeholder="e.g. Vishwas Sanitary Website"
              maxLength={160}
              required
              autoFocus
            />
          </Field>

          <Field
            label="Short tag"
            htmlFor="project-tag"
            hint="Shown beside the title, e.g. “Live site”."
          >
            <input
              id="project-tag"
              className="adm-input"
              value={form.tag}
              onChange={(event) => update("tag", event.target.value)}
              placeholder="Live site"
              maxLength={40}
            />
          </Field>

          <Field
            label="Sort order"
            htmlFor="project-order"
            hint="Optional. Lower numbers appear first."
          >
            <input
              id="project-order"
              className="adm-input"
              type="number"
              min="0"
              max="9999"
              value={form.sortOrder}
              onChange={(event) => update("sortOrder", event.target.value)}
              placeholder="Auto"
            />
          </Field>

          <Field
            label="Thumbnail image"
            className="adm-field-full"
            hint="Recommended: square or landscape image."
          >
            <ImageUpload
              label="Project thumbnail"
              aspect="wide"
              value={form.image}
              onChange={(value) => update("image", value)}
            />
          </Field>

          <Field
            label="Description"
            htmlFor="project-description"
            className="adm-field-full"
            hint={`${form.description.length} / 4000 characters`}
          >
            <textarea
              id="project-description"
              className="adm-textarea"
              rows={5}
              value={form.description}
              onChange={(event) => update("description", event.target.value)}
              maxLength={4000}
              placeholder="What is this project, and what did you build?"
            />
          </Field>

          <Field
            label="Technologies used"
            htmlFor="project-technologies"
            className="adm-field-full"
            hint="Separate each technology with a comma."
          >
            <input
              id="project-technologies"
              className="adm-input"
              value={form.technologies}
              onChange={(event) => update("technologies", event.target.value)}
              placeholder="React, Node.js, AI tools"
            />
          </Field>

          <Field
            label="GitHub repository URL"
            htmlFor="project-github"
            hint="Optional. Must start with https://"
          >
            <input
              id="project-github"
              className="adm-input"
              type="url"
              value={form.githubUrl}
              onChange={(event) => update("githubUrl", event.target.value)}
              placeholder="https://github.com/…"
            />
          </Field>

          <Field
            label="Live demo URL"
            htmlFor="project-live"
            hint="Optional. Must start with https://"
          >
            <input
              id="project-live"
              className="adm-input"
              type="url"
              value={form.liveUrl}
              onChange={(event) => update("liveUrl", event.target.value)}
              placeholder="https://your-project.com"
            />
          </Field>

          <div className="adm-field adm-field-full">
            <Switch
              id="project-featured"
              checked={form.featured}
              onChange={(value) => update("featured", value)}
              label="Featured project"
              description="Featured projects get a highlighted badge on the public card."
            />
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(preview)}
        onClose={() => setPreview(null)}
        title="Project preview"
        subtitle="This is how the project details will look."
        size="lg"
        footer={
          <>
            <button
              type="button"
              className="adm-btn adm-btn-ghost"
              onClick={() => setPreview(null)}
            >
              Close
            </button>
            {preview?.liveUrl ? (
              <a
                className="adm-btn adm-btn-primary"
                href={preview.liveUrl}
                target="_blank"
                rel="noreferrer"
              >
                <ExternalLink size={15} />
                Open live demo
              </a>
            ) : null}
          </>
        }
      >
        {preview ? (
          <div className="adm-preview">
            <div className="adm-preview-media">
              {preview.image ? (
                <img
                  src={mediaUrl(preview.image)}
                  alt={preview.title}
                  loading="lazy"
                  decoding="async"
                />
              ) : (
                <span>
                  <ImageIcon size={34} />
                  No thumbnail
                </span>
              )}
            </div>
            <div className="adm-preview-body">
              <div className="adm-preview-badges">
                {preview.tag ? (
                  <span className="adm-badge adm-badge-neutral">
                    {preview.tag}
                  </span>
                ) : null}
                {preview.featured ? (
                  <span className="adm-badge adm-badge-warning">
                    <Star size={11} fill="currentColor" /> Featured
                  </span>
                ) : null}
              </div>
              <h2>{preview.title}</h2>
              <p>
                {preview.description ||
                  "No description has been added for this project yet."}
              </p>

              {preview.technologies?.length ? (
                <>
                  <h3>Technologies</h3>
                  <div className="adm-tech-list">
                    {preview.technologies.map((tech) => (
                      <span key={tech}>{tech}</span>
                    ))}
                  </div>
                </>
              ) : null}

              <div className="adm-preview-links">
                {preview.liveUrl ? (
                  <a
                    className="adm-btn adm-btn-primary adm-btn-sm"
                    href={preview.liveUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <ExternalLink size={14} />
                    Live demo
                  </a>
                ) : null}
                {preview.githubUrl ? (
                  <a
                    className="adm-btn adm-btn-ghost adm-btn-sm"
                    href={preview.githubUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <CodeXml size={14} />
                    GitHub repository
                  </a>
                ) : null}
                {!preview.liveUrl && !preview.githubUrl ? (
                  <span className="adm-preview-nolinks">
                    No project links added yet.
                  </span>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this project?"
        message={
          deleteTarget
            ? `“${deleteTarget.title}” and its uploaded thumbnail will be removed. This cannot be undone.`
            : ""
        }
        confirmLabel={deleting ? "Deleting…" : "Delete project"}
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
