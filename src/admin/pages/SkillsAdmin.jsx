import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Layers3,
  Pencil,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { api } from "../../lib/api";
import { notifyPortfolioUpdated } from "../../lib/sync";
import EmptyState from "../components/EmptyState";
import { Field } from "../components/Field";
import { PageLoader } from "../components/Loader";
import { ConfirmDialog, Modal } from "../components/Modal";
import { useToast } from "../components/Toast";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

const emptyForm = {
  name: "",
  category: "",
  level: 70,
  sortOrder: "",
};

export default function SkillsAdmin() {
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useDocumentTitle("Skills");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api.get("/admin/skills");
      setSkills(data.skills || []);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const categories = useMemo(
    () => Array.from(new Set(skills.map((skill) => skill.category))).sort(),
    [skills],
  );

  const averageLevel = skills.length
    ? Math.round(
        skills.reduce((sum, skill) => sum + Number(skill.level || 0), 0) /
          skills.length,
      )
    : 0;

  const filtered =
    filter === "All"
      ? skills
      : skills.filter((skill) => skill.category === filter);

  useEffect(() => {
    if (filter !== "All" && !categories.includes(filter)) {
      setFilter("All");
    }
  }, [categories, filter]);

  useEffect(() => {
    if (loading) return;
    if (searchParams.get("new") === "1") {
      setEditing(null);
      setForm({ ...emptyForm, category: filter === "All" ? "" : filter });
      setModalOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [filter, loading, searchParams, setSearchParams]);

  function openCreate() {
    setEditing(null);
    setForm({
      ...emptyForm,
      category: filter === "All" ? categories[0] || "" : filter,
    });
    setModalOpen(true);
  }

  function openEdit(skill) {
    setEditing(skill);
    setForm({
      name: skill.name,
      category: skill.category,
      level: skill.level,
      sortOrder: skill.sortOrder,
    });
    setModalOpen(true);
  }

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleSave(event) {
    event.preventDefault();
    if (!form.name.trim() || !form.category.trim()) {
      toast.error("Skill name and category are required.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        category: form.category.trim(),
        level: Number(form.level),
        ...(form.sortOrder !== ""
          ? { sortOrder: Number(form.sortOrder) }
          : {}),
      };

      if (editing) {
        const data = await api.put(`/admin/skills/${editing.id}`, payload);
        setSkills((current) =>
          current.map((skill) =>
            skill.id === editing.id ? data.skill : skill,
          ),
        );
        toast.success("Skill updated.");
      } else {
        const data = await api.post("/admin/skills", payload);
        setSkills((current) => [...current, data.skill]);
        toast.success("Skill added.");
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
      await api.delete(`/admin/skills/${deleteTarget.id}`);
      setSkills((current) =>
        current.filter((skill) => skill.id !== deleteTarget.id),
      );
      notifyPortfolioUpdated();
      toast.success("Skill deleted.");
      setDeleteTarget(null);
    } catch (deleteError) {
      toast.error(deleteError.message);
    } finally {
      setDeleting(false);
    }
  }

  if (loading) return <PageLoader label="Loading your skills…" />;

  if (error) {
    return (
      <div className="adm-error-card">
        <h2>We couldn't load your skills</h2>
        <p>{error}</p>
        <button type="button" className="adm-btn adm-btn-primary" onClick={load}>
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="adm-page">
      <div className="adm-page-head">
        <div>
          <p className="adm-eyebrow">Portfolio content</p>
          <h1 className="adm-page-title">Skills</h1>
          <p className="adm-page-sub">
            Organise your abilities by category and set a proficiency level for
            each one.
          </p>
        </div>
        <div className="adm-page-actions">
          <button
            type="button"
            className="adm-btn adm-btn-primary"
            onClick={openCreate}
          >
            <Plus size={16} />
            Add skill
          </button>
        </div>
      </div>

      <div className="adm-summary-strip">
        <div className="adm-summary-item">
          <span className="adm-summary-icon is-rose">
            <Sparkles size={18} />
          </span>
          <div>
            <strong>{skills.length}</strong>
            <span>Total skills</span>
          </div>
        </div>
        <div className="adm-summary-item">
          <span className="adm-summary-icon is-gold">
            <Layers3 size={18} />
          </span>
          <div>
            <strong>{categories.length}</strong>
            <span>Categories</span>
          </div>
        </div>
        <div className="adm-summary-item">
          <span className="adm-summary-icon is-green">
            <TrendingUp size={18} />
          </span>
          <div>
            <strong>{averageLevel}%</strong>
            <span>Average proficiency</span>
          </div>
        </div>
      </div>

      <div className="adm-toolbar">
        <div className="adm-filter-tabs" role="tablist" aria-label="Skill categories">
          {["All", ...categories].map((category) => (
            <button
              key={category}
              type="button"
              role="tab"
              aria-selected={filter === category}
              className={`adm-filter-tab ${filter === category ? "is-active" : ""}`.trim()}
              onClick={() => setFilter(category)}
            >
              {category}
              <span>
                {category === "All"
                  ? skills.length
                  : skills.filter((skill) => skill.category === category).length}
              </span>
            </button>
          ))}
        </div>
        <span className="adm-toolbar-count">
          <SlidersHorizontal size={14} />
          {filtered.length} shown
        </span>
      </div>

      {filtered.length ? (
        <div className="adm-skill-grid">
          {filtered.map((skill) => (
            <article className="adm-skill-card" key={skill.id}>
              <div className="adm-skill-card-top">
                <span className="adm-badge adm-badge-neutral">
                  {skill.category}
                </span>
                <div className="adm-row-actions">
                  <button
                    type="button"
                    className="adm-btn-icon"
                    onClick={() => openEdit(skill)}
                    aria-label={`Edit ${skill.name}`}
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    type="button"
                    className="adm-btn-icon adm-btn-icon-danger"
                    onClick={() => setDeleteTarget(skill)}
                    aria-label={`Delete ${skill.name}`}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              <h3 className="adm-skill-name">{skill.name}</h3>

              <div className="adm-skill-level-row">
                <span>Proficiency</span>
                <strong>{skill.level}%</strong>
              </div>
              <div className="adm-skill-track">
                <span
                  style={{
                    width: `${Math.max(0, Math.min(100, skill.level))}%`,
                  }}
                />
              </div>

              <span className="adm-skill-order">Sort order {skill.sortOrder}</span>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Sparkles}
          title={filter === "All" ? "No skills yet" : `No skills in ${filter}`}
          message={
            filter === "All"
              ? "Add your first skill to start building your skills section."
              : "Try another category or add a skill to this one."
          }
          action={
            <button
              type="button"
              className="adm-btn adm-btn-primary"
              onClick={openCreate}
            >
              <Plus size={16} />
              Add skill
            </button>
          }
        />
      )}

      <Modal
        open={modalOpen}
        onClose={() => {
          if (!saving) setModalOpen(false);
        }}
        title={editing ? "Edit skill" : "Add a new skill"}
        subtitle={
          editing
            ? "Update the details visitors see on your portfolio."
            : "Give your skill a name, category and proficiency level."
        }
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
              form="skill-form"
              className="adm-btn adm-btn-primary"
              disabled={saving}
            >
              {saving ? "Saving…" : editing ? "Save changes" : "Add skill"}
            </button>
          </>
        }
      >
        <form id="skill-form" className="adm-form-grid" onSubmit={handleSave}>
          <Field
            label="Skill name"
            htmlFor="skill-name"
            required
            className="adm-field-full"
          >
            <input
              id="skill-name"
              className="adm-input"
              value={form.name}
              onChange={(event) => update("name", event.target.value)}
              placeholder="e.g. Digital Marketing basics"
              maxLength={100}
              required
              autoFocus
            />
          </Field>

          <Field
            label="Category"
            htmlFor="skill-category"
            required
            hint="Choose an existing category or type a new one."
          >
            <input
              id="skill-category"
              className="adm-input"
              value={form.category}
              onChange={(event) => update("category", event.target.value)}
              placeholder="Frontend, Backend, Tools…"
              list="skill-category-options"
              maxLength={60}
              required
            />
            <datalist id="skill-category-options">
              {categories.map((category) => (
                <option key={category} value={category} />
              ))}
            </datalist>
          </Field>

          <Field
            label="Sort order"
            htmlFor="skill-order"
            hint="Optional. Lower numbers appear first."
          >
            <input
              id="skill-order"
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
            label={`Proficiency — ${form.level}%`}
            htmlFor="skill-level"
            className="adm-field-full"
          >
            <div className="adm-range-row">
              <input
                id="skill-level"
                className="adm-range"
                type="range"
                min="0"
                max="100"
                step="1"
                value={form.level}
                onChange={(event) => update("level", event.target.value)}
              />
              <input
                className="adm-input adm-input-level"
                type="number"
                min="0"
                max="100"
                value={form.level}
                onChange={(event) => update("level", event.target.value)}
                aria-label="Proficiency percentage"
              />
            </div>
          </Field>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this skill?"
        message={
          deleteTarget
            ? `“${deleteTarget.name}” will be removed from your portfolio immediately. This cannot be undone.`
            : ""
        }
        confirmLabel={deleting ? "Deleting…" : "Delete skill"}
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
