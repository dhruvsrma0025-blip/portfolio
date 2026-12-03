import { useCallback, useEffect, useState } from "react";
import {
  CheckCheck,
  Mail,
  MailOpen,
  Reply,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { api } from "../../lib/api";
import {
  formatDate,
  formatDateTime,
  initials,
  relativeTime,
  truncate,
} from "../../lib/format";
import EmptyState from "../components/EmptyState";
import { PageLoader } from "../components/Loader";
import { ConfirmDialog, Modal } from "../components/Modal";
import { useToast } from "../components/Toast";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

const filters = [
  { value: "all", label: "All" },
  { value: "unread", label: "Unread" },
  { value: "read", label: "Read" },
];

function replyHref(message) {
  const subject = encodeURIComponent(
    `Re: ${message.subject || "Your portfolio message"}`,
  );
  const body = encodeURIComponent(
    `\n\n---\nOriginal message from ${message.name} <${message.email}>\n${message.message}`,
  );
  return `mailto:${message.email}?subject=${subject}&body=${body}`;
}

export default function MessagesAdmin() {
  const toast = useToast();
  const [messages, setMessages] = useState([]);
  const [total, setTotal] = useState(0);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);

  useDocumentTitle("Contact Messages");

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 320);
    return () => window.clearTimeout(timer);
  }, [search]);

  const load = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) setFetching(true);
      setError("");
      try {
        const params = new URLSearchParams({ filter });
        if (debouncedSearch) params.set("search", debouncedSearch);
        const data = await api.get(`/admin/messages?${params.toString()}`);
        setMessages(data.messages || []);
        setTotal(data.total || 0);
        setUnread(data.unread || 0);
      } catch (loadError) {
        setError(loadError.message);
      } finally {
        setLoading(false);
        setFetching(false);
      }
    },
    [debouncedSearch, filter],
  );

  useEffect(() => {
    load();
  }, [load]);

  function notifyBadge() {
    window.dispatchEvent(new Event("admin:messages-updated"));
  }

  async function setReadState(message, isRead) {
    try {
      const data = await api.patch(`/admin/messages/${message.id}`, { isRead });
      setMessages((current) =>
        current.map((item) =>
          item.id === message.id ? data.message : item,
        ),
      );
      setSelected((current) =>
        current?.id === message.id ? data.message : current,
      );
      setUnread(data.unread ?? Math.max(0, unread + (isRead ? -1 : 1)));
      notifyBadge();
    } catch (readError) {
      toast.error(readError.message);
    }
  }

  function openMessage(message) {
    setSelected(message);
    if (!message.isRead) {
      setReadState(message, true);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const data = await api.delete(`/admin/messages/${deleteTarget.id}`);
      setMessages((current) =>
        current.filter((item) => item.id !== deleteTarget.id),
      );
      setTotal((current) => Math.max(0, current - 1));
      setUnread(
        data.unread ??
          Math.max(0, unread - (deleteTarget.isRead ? 0 : 1)),
      );
      setSelected((current) =>
        current?.id === deleteTarget.id ? null : current,
      );
      setDeleteTarget(null);
      notifyBadge();
      toast.success("Message deleted.");
    } catch (deleteError) {
      toast.error(deleteError.message);
    } finally {
      setDeleting(false);
    }
  }

  async function markAllRead() {
    if (!unread) return;
    setMarkingAll(true);
    try {
      const data = await api.post("/admin/messages/read-all");
      setMessages((current) =>
        current.map((message) => ({ ...message, isRead: true })),
      );
      setSelected((current) =>
        current ? { ...current, isRead: true } : current,
      );
      setUnread(data.unread ?? 0);
      notifyBadge();
      toast.success("All messages marked as read.");
    } catch (markError) {
      toast.error(markError.message);
    } finally {
      setMarkingAll(false);
    }
  }

  if (loading) return <PageLoader label="Opening your inbox…" />;

  if (error && !messages.length) {
    return (
      <div className="adm-error-card">
        <h2>We couldn't load your messages</h2>
        <p>{error}</p>
        <button
          type="button"
          className="adm-btn adm-btn-primary"
          onClick={() => load()}
        >
          Try again
        </button>
      </div>
    );
  }

  const read = Math.max(0, total - unread);
  const filterCounts = { all: total, unread, read };

  return (
    <div className="adm-page">
      <div className="adm-page-head">
        <div>
          <p className="adm-eyebrow">Inbox</p>
          <h1 className="adm-page-title">Contact messages</h1>
          <p className="adm-page-sub">
            Read every message submitted through your portfolio contact form.
          </p>
        </div>
        <div className="adm-page-actions">
          <button
            type="button"
            className="adm-btn adm-btn-ghost"
            onClick={markAllRead}
            disabled={!unread || markingAll}
          >
            <CheckCheck size={16} />
            {markingAll ? "Marking…" : "Mark all read"}
          </button>
        </div>
      </div>

      <div className="adm-summary-strip">
        <div className="adm-summary-item">
          <span className="adm-summary-icon is-blue">
            <Mail size={18} />
          </span>
          <div>
            <strong>{total}</strong>
            <span>Total messages</span>
          </div>
        </div>
        <div className="adm-summary-item">
          <span className="adm-summary-icon is-rose">
            <MailOpen size={18} />
          </span>
          <div>
            <strong>{unread}</strong>
            <span>Unread</span>
          </div>
        </div>
        <div className="adm-summary-item">
          <span className="adm-summary-icon is-green">
            <CheckCheck size={18} />
          </span>
          <div>
            <strong>{read}</strong>
            <span>Read</span>
          </div>
        </div>
      </div>

      <div className="adm-toolbar adm-message-toolbar">
        <div className="adm-filter-tabs" role="tablist" aria-label="Message filters">
          {filters.map((item) => (
            <button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={filter === item.value}
              className={`adm-filter-tab ${filter === item.value ? "is-active" : ""}`.trim()}
              onClick={() => setFilter(item.value)}
            >
              {item.label}
              <span>{filterCounts[item.value]}</span>
            </button>
          ))}
        </div>

        <div className="adm-search">
          <Search aria-hidden="true" size={16} />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name, email, subject…"
            aria-label="Search messages"
          />
          {search ? (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          ) : null}
          {fetching ? <span className="adm-search-loading" /> : null}
        </div>
      </div>

      {messages.length ? (
        <div className="adm-message-list">
          {messages.map((message) => (
            <article
              key={message.id}
              className={`adm-message-row ${message.isRead ? "" : "is-unread"}`.trim()}
            >
              <button
                type="button"
                className="adm-message-open"
                onClick={() => openMessage(message)}
                aria-label={`Open message from ${message.name}`}
              >
                <span className="adm-msg-avatar">
                  {initials(message.name)}
                </span>
                <span className="adm-msg-main">
                  <span className="adm-msg-top">
                    <strong>{message.name}</strong>
                    <span className="adm-msg-email">{message.email}</span>
                    <time dateTime={message.createdAt}>
                      {relativeTime(message.createdAt)}
                    </time>
                  </span>
                  <span className="adm-msg-subject">
                    {message.subject || "Portfolio enquiry"}
                  </span>
                  <span className="adm-msg-snippet">
                    {truncate(message.message, 150)}
                  </span>
                </span>
                {!message.isRead ? (
                  <span className="adm-unread-dot" aria-label="Unread" />
                ) : null}
              </button>

              <div className="adm-msg-actions">
                <button
                  type="button"
                  className="adm-btn-icon"
                  onClick={() => setReadState(message, !message.isRead)}
                  aria-label={
                    message.isRead ? "Mark as unread" : "Mark as read"
                  }
                  title={message.isRead ? "Mark as unread" : "Mark as read"}
                >
                  {message.isRead ? <Mail size={15} /> : <MailOpen size={15} />}
                </button>
                <a
                  href={replyHref(message)}
                  className="adm-btn-icon"
                  aria-label={`Reply to ${message.name} by email`}
                  title="Reply by email"
                >
                  <Reply size={15} />
                </a>
                <button
                  type="button"
                  className="adm-btn-icon adm-btn-icon-danger"
                  onClick={() => setDeleteTarget(message)}
                  aria-label={`Delete message from ${message.name}`}
                  title="Delete message"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Mail}
          title={
            debouncedSearch
              ? "No messages match your search"
              : filter === "unread"
                ? "No unread messages"
                : filter === "read"
                  ? "No read messages yet"
                  : "Your inbox is empty"
          }
          message={
            debouncedSearch
              ? "Try a different name, email or subject."
              : "Messages sent through the portfolio contact form will appear here."
          }
          action={
            debouncedSearch ? (
              <button
                type="button"
                className="adm-btn adm-btn-ghost"
                onClick={() => setSearch("")}
              >
                Clear search
              </button>
            ) : null
          }
        />
      )}

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title="Message"
        subtitle={selected ? formatDate(selected.createdAt) : ""}
        size="lg"
        footer={
          selected ? (
            <>
              <button
                type="button"
                className="adm-btn adm-btn-ghost"
                onClick={() => setReadState(selected, !selected.isRead)}
              >
                {selected.isRead ? (
                  <>
                    <Mail size={15} /> Mark unread
                  </>
                ) : (
                  <>
                    <MailOpen size={15} /> Mark read
                  </>
                )}
              </button>
              <button
                type="button"
                className="adm-btn adm-btn-ghost adm-btn-quiet-danger"
                onClick={() => setDeleteTarget(selected)}
              >
                <Trash2 size={15} /> Delete
              </button>
              <a
                className="adm-btn adm-btn-primary"
                href={replyHref(selected)}
              >
                <Reply size={15} /> Reply by email
              </a>
            </>
          ) : null
        }
      >
        {selected ? (
          <div className="adm-message-detail">
            <div className="adm-message-detail-head">
              <span className="adm-msg-avatar is-large">
                {initials(selected.name)}
              </span>
              <div>
                <h2>{selected.name}</h2>
                <a href={`mailto:${selected.email}`}>{selected.email}</a>
              </div>
              <span
                className={`adm-badge ${
                  selected.isRead ? "adm-badge-neutral" : "adm-badge-warning"
                }`}
              >
                {selected.isRead ? "Read" : "Unread"}
              </span>
            </div>

            <div className="adm-message-detail-subject">
              {selected.subject || "Portfolio enquiry"}
            </div>
            <p className="adm-message-detail-body">{selected.message}</p>
            <div className="adm-message-detail-meta">
              Received {formatDateTime(selected.createdAt)}
            </div>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this message?"
        message={
          deleteTarget
            ? `The message from ${deleteTarget.name} will be permanently removed. This cannot be undone.`
            : ""
        }
        confirmLabel={deleting ? "Deleting…" : "Delete message"}
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
