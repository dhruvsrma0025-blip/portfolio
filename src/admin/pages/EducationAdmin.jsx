import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  BadgeCheck,
  Building2,
  CalendarRange,
  Clock,
  GraduationCap,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { api } from "../../lib/api";
import { formatYearRange } from "../../lib/format";
import { notifyPortfolioUpdated } from "../../lib/sync";
import EmptyState from "../components/EmptyState";
import { Field } from "../components/Field";
import { PageLoader } from "../components/Loader";
import { ConfirmDialog, Modal } from "../components/Modal";
import { useToast } from "../components/Toast";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

const emptyForm = {
  institution: "",
  degree: "",
  startYear: "",
  endYear: "",
  status: "Completed",
  description: "",
  sortOrder: "",
};

export default function EducationAdmin() {
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [education, setEducation] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useDocumentTitle("Education");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api.get("/admin/education");
      setEducation(data.education || []);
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

  function openEdit(item) {
    setEditing(item);
    setForm({
      institution: item.institution,
      degree: item.degree,
      startYear: item.startYear || "",
      endYear: item.endYear || "",
      status: item.status || "Completed",
      description: item.description || "",
      sortOrder: item.sortOrder,
    });
    setModalOpen(true);
  }

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleSave(event) {
    event.preventDefault();
    if (!form.institution.trim() || !form.degree.trim()) {
      toast.error("Institution and degree are required.");
      return;
    }
    if (
      form.startYear &&
      form.endYear &&
      Number(form.endYear) < Number(form.startYear)
    ) {
      toast.error("End year cannot be before the start year.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        institution: form.institution.trim(),
        degree: form.degree.trim(),
        startYear: form.startYear.trim(),
        endYear: form.endYear.trim(),
        status: form.status,
        description: form.description.trim(),
        ...(form.sortOrder !== ""
          ? { sortOrder: Number(form.sortOrder) }
          : {}),
      };

      if (editing) {
        const data = await api.put(`/admin/education/${editing.id}`, payload);
        setEducation((current) =>
          current.map((item) =>
            item.id === editing.id ? data.education : item,
          ),
        );
        toast.success("Education record updated.");
      } else {
        const data = await api.post("/admin/education", payload);
        setEducation((current) => [...current, data.education]);
        toast.success("Education record added.");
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
      await api.delete(`/admin/education/${deleteTarget.id}`);
      setEducation((current) =>
        current.filter((item) => item.id !== deleteTarget.id),
      );
      notifyPortfolioUpdated();
      toast.success("Education record deleted.");
      setDeleteTarget(null);
    } catch (deleteError) {
      toast.error(deleteError.message);
    } finally {
      setDeleting(false);
    }
  }

  if (loading) return <PageLoader label="Loading your education…" />;

  if (error) {
    return (
      <div className="adm-error-card">
        <h2>We couldn't load your education</h2>
        <p>{error}</p>
        <button type="button" className="adm-btn adm-btn-primary" onClick={load}>
          Try again
        </button>
      </div>
    );
  }

  const completed = education.filter(
    (item) => item.status === "Completed",
  ).length;
  const pursuing = education.filter((item) => item.status === "Pursuing").length;

  return (
    <div className="adm-page">
      <div className="adm-page-head">
        <div>
          <p className="adm-eyebrow">Portfolio content</p>
          <h1 className="adm-page-title">Education</h1>
          <p className="adm-page-sub">
            Keep your courses, training and qualifications up to date.
          </p>
        </div>
        <div className="adm-page-actions">
          <button
            type="button"
            className="adm-btn adm-btn-primary"
            onClick={openCreate}
          >
            <Plus size={16} />
            Add record
          </button>
        </div>
      </div>

      <div className="adm-summary-strip">
        <div className="adm-summary-item">
          <span className="adm-summary-icon is-rose">
            <GraduationCap size={18} />
          </span>
          <div>
            <strong>{education.length}</strong>
            <span>Total records</span>
          </div>
        </div>
        <div className="adm-summary-item">
          <span className="adm-summary-icon is-green">
            <BadgeCheck size={18} />
          </span>
          <div>
            <strong>{completed}</strong>
            <span>Completed</span>
          </div>
        </div>
        <div className="adm-summary-item">
          <span className="adm-summary-icon is-gold">
            <Clock size={18} />
          </span>
          <div>
            <strong>{pursuing}</strong>
            <span>In progress</span>
          </div>
        </div>
      </div>

      {education.length ? (
        <div className="adm-timeline">
          {education.map((item) => {
            const years = formatYearRange(
              item.startYear,
              item.endYear,
              item.status,
            );
            return (
              <article className="adm-timeline-item" key={item.id}>
                <span className="adm-timeline-marker">
                  <GraduationCap aria-hidden="true" size={18} />
                </span>
                <div className="adm-timeline-card">
                  <div className="adm-timeline-top">
                    <span
                      className={`adm-badge ${
                        item.status === "Completed"
                          ? "adm-badge-success"
                          : item.status === "Pursuing"
                            ? "adm-badge-warning"
                            : "adm-badge-neutral"
                      }`}
                    >
                      {item.status}
                    </span>
                    <div className="adm-row-actions">
                      <button
                        type="button"
                        className="adm-btn-icon"
                        onClick={() => openEdit(item)}
                        aria-label={`Edit ${item.degree}`}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        className="adm-btn-icon adm-btn-icon-danger"
                        onClick={() => setDeleteTarget(item)}
                        aria-label={`Delete ${item.degree}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>

                  <h3>{item.degree}</h3>
                  <p className="adm-timeline-meta">
                    <Building2 aria-hidden="true" size={15} />
                    <span>{item.institution}</span>
                    {years ? (
                      <>
                        <span className="adm-meta-dot" aria-hidden="true">
                          ·
                        </span>
                        <CalendarRange aria-hidden="true" size={14} />
                        <span>{years}</span>
                      </>
                    ) : null}
                  </p>
                  {item.description ? (
                    <p className="adm-timeline-description">{item.description}</p>
                  ) : null}
                  <span className="adm-timeline-order">
                    Sort order {item.sortOrder}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={GraduationCap}
          title="No education records yet"
          message="Add your first course, certification or qualification."
          action={
            <button
              type="button"
              className="adm-btn adm-btn-primary"
              onClick={openCreate}
            >
              <Plus size={16} />
              Add record
            </button>
          }
        />
      )}

      <Modal
        open={modalOpen}
        onClose={() => {
          if (!saving) setModalOpen(false);
        }}
        title={editing ? "Edit education record" : "Add education record"}
        subtitle="Institution, course, years and a short description."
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
              form="education-form"
              className="adm-btn adm-btn-primary"
              disabled={saving}
            >
              {saving ? "Saving…" : editing ? "Save changes" : "Add record"}
            </button>
          </>
        }
      >
        <form id="education-form" className="adm-form-grid" onSubmit={handleSave}>
          <Field
            label="Institution name"
            htmlFor="education-institution"
            required
          >
            <input
              id="education-institution"
              className="adm-input"
              value={form.institution}
              onChange={(event) => update("institution", event.target.value)}
              placeholder="NIELIT, CTI, ITI…"
              maxLength={160}
              required
              autoFocus
            />
          </Field>

          <Field label="Degree or course" htmlFor="education-degree" required>
            <input
              id="education-degree"
              className="adm-input"
              value={form.degree}
              onChange={(event) => update("degree", event.target.value)}
              placeholder="O Level, Digital Marketing…"
              maxLength={160}
              required
            />
          </Field>

          <Field label="Start year" htmlFor="education-start">
            <input
              id="education-start"
              className="adm-input"
              inputMode="numeric"
              value={form.startYear}
              onChange={(event) => update("startYear", event.target.value)}
              placeholder="2025"
              maxLength={4}
            />
          </Field>

          <Field label="End year" htmlFor="education-end">
            <input
              id="education-end"
              className="adm-input"
              inputMode="numeric"
              value={form.endYear}
              onChange={(event) => update("endYear", event.target.value)}
              placeholder="2026 or leave blank"
              maxLength={4}
            />
          </Field>

          <Field label="Status" htmlFor="education-status">
            <select
              id="education-status"
              className="adm-select"
              value={form.status}
              onChange={(event) => update("status", event.target.value)}
            >
              <option>Completed</option>
              <option>Pursuing</option>
              <option>Planned</option>
              <option>On hold</option>
            </select>
          </Field>

          <Field
            label="Sort order"
            htmlFor="education-order"
            hint="Optional. Lower numbers appear first."
          >
            <input
              id="education-order"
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
            label="Description"
            htmlFor="education-description"
            className="adm-field-full"
            hint={`${form.description.length} / 3000 characters`}
          >
            <textarea
              id="education-description"
              className="adm-textarea"
              rows={5}
              value={form.description}
              onChange={(event) => update("description", event.target.value)}
              maxLength={3000}
              placeholder="What did you learn or achieve?"
            />
          </Field>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this education record?"
        message={
          deleteTarget
            ? `“${deleteTarget.degree}” at ${deleteTarget.institution} will be removed from your portfolio. This cannot be undone.`
            : ""
        }
        confirmLabel={deleting ? "Deleting…" : "Delete record"}
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
