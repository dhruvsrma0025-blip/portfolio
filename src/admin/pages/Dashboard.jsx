import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ExternalLink,
  FolderKanban,
  GraduationCap,
  Mail,
  Plus,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { api, mediaUrl } from "../../lib/api";
import {
  formatDate,
  greeting,
  initials,
  relativeTime,
  todayLabel,
  truncate,
} from "../../lib/format";
import { MessagesBarChart, SkillsDonut } from "../components/Charts";
import EmptyState from "../components/EmptyState";
import { PageLoader } from "../components/Loader";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

const statCards = [
  {
    key: "projects",
    label: "Total Projects",
    icon: FolderKanban,
    tone: "rose",
    to: "/admin/projects",
    meta: "Portfolio case studies",
  },
  {
    key: "skills",
    label: "Total Skills",
    icon: Sparkles,
    tone: "gold",
    to: "/admin/skills",
    meta: "Across your categories",
  },
  {
    key: "education",
    label: "Education Records",
    icon: GraduationCap,
    tone: "green",
    to: "/admin/education",
    meta: "Training and courses",
  },
  {
    key: "messages",
    label: "Contact Messages",
    icon: Mail,
    tone: "blue",
    to: "/admin/messages",
    meta: "From the contact form",
  },
];

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useDocumentTitle("Dashboard");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api.get("/admin/stats");
      setStats(data);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <PageLoader label="Loading your overview…" />;

  if (error || !stats) {
    return (
      <div className="adm-error-card">
        <h2>We couldn't load your dashboard</h2>
        <p>{error || "Please try again."}</p>
        <button type="button" className="adm-btn adm-btn-primary" onClick={load}>
          Try again
        </button>
      </div>
    );
  }

  const firstName = String(user?.name || "there").split(" ")[0];
  const { counts } = stats;

  return (
    <div className="adm-page">
      <div className="adm-page-head">
        <div>
          <p className="adm-eyebrow">Dashboard</p>
          <h1 className="adm-page-title">
            {greeting()}, {firstName}.
          </h1>
          <p className="adm-page-sub">
            {todayLabel()} · Here&apos;s what&apos;s happening across your
            portfolio.
          </p>
        </div>
        <div className="adm-page-actions">
          <Link to="/admin/projects?new=1" className="adm-btn adm-btn-primary">
            <Plus size={16} />
            New project
          </Link>
          <Link to="/admin/skills?new=1" className="adm-btn adm-btn-ghost">
            <Sparkles size={16} />
            Add skill
          </Link>
        </div>
      </div>

      {!user?.passwordChangedAt ? (
        <div className="adm-alert adm-alert-warning">
          <span className="adm-alert-icon">
            <ShieldAlert aria-hidden="true" size={20} />
          </span>
          <div className="adm-alert-copy">
            <strong>Secure your admin account</strong>
            <p>
              You&apos;re still using the initial password. Change it now to
              protect your portfolio.
            </p>
          </div>
          <Link
            to="/admin/settings?tab=security"
            className="adm-btn adm-btn-ghost adm-btn-sm"
          >
            Change password
          </Link>
        </div>
      ) : null}

      <div className="adm-stats">
        {statCards.map((card) => {
          const Icon = card.icon;
          const isMessages = card.key === "messages";
          return (
            <Link
              key={card.key}
              to={card.to}
              className={`adm-stat is-${card.tone}`}
            >
              <div className="adm-stat-top">
                <span className="adm-stat-icon">
                  <Icon aria-hidden="true" size={21} strokeWidth={1.8} />
                </span>
                <ArrowRight className="adm-stat-arrow" size={16} />
              </div>
              <span className="adm-stat-value">{counts[card.key]}</span>
              <span className="adm-stat-label">{card.label}</span>
              <span className="adm-stat-meta">
                {isMessages && counts.unreadMessages > 0 ? (
                  <span className="adm-stat-unread">
                    {counts.unreadMessages} unread
                  </span>
                ) : (
                  card.meta
                )}
              </span>
            </Link>
          );
        })}
      </div>

      <div className="adm-dash-grid">
        <section className="adm-card adm-card-chart">
          <div className="adm-card-head">
            <div>
              <h2 className="adm-card-title">Message activity</h2>
              <p className="adm-card-sub">Messages received over the last 7 days</p>
            </div>
            <Link to="/admin/messages" className="adm-text-link">
              Open inbox <ArrowRight size={14} />
            </Link>
          </div>
          <div className="adm-card-body">
            <MessagesBarChart data={stats.messagesByDay} />
          </div>
        </section>

        <section className="adm-card">
          <div className="adm-card-head">
            <div>
              <h2 className="adm-card-title">Skills mix</h2>
              <p className="adm-card-sub">How your skills are distributed</p>
            </div>
            <Link to="/admin/skills" className="adm-text-link">
              Manage <ArrowRight size={14} />
            </Link>
          </div>
          <div className="adm-card-body">
            {stats.skillsByCategory.length ? (
              <SkillsDonut data={stats.skillsByCategory} />
            ) : (
              <EmptyState
                compact
                icon={Sparkles}
                title="No skills yet"
                message="Add skills to see the category breakdown."
              />
            )}
          </div>
        </section>
      </div>

      <div className="adm-dash-lower">
        <section className="adm-card">
          <div className="adm-card-head">
            <div>
              <h2 className="adm-card-title">Recent messages</h2>
              <p className="adm-card-sub">The latest notes from your contact form</p>
            </div>
            <Link to="/admin/messages" className="adm-text-link">
              View all <ArrowRight size={14} />
            </Link>
          </div>
          <div className="adm-card-body is-flush">
            {stats.recentMessages.length ? (
              <ul className="adm-recent-messages">
                {stats.recentMessages.map((message) => (
                  <li key={message.id}>
                    <Link
                      to="/admin/messages"
                      className="adm-recent-message"
                    >
                      <span className="adm-mini-avatar">
                        {initials(message.name)}
                      </span>
                      <span className="adm-recent-copy">
                        <span className="adm-recent-top">
                          <strong>{message.name}</strong>
                          <time dateTime={message.createdAt}>
                            {relativeTime(message.createdAt)}
                          </time>
                        </span>
                        <span className="adm-recent-subject">
                          {message.subject || "Portfolio enquiry"}
                        </span>
                        <span className="adm-recent-snippet">
                          {truncate(message.message, 92)}
                        </span>
                      </span>
                      {!message.isRead ? (
                        <span
                          className="adm-unread-dot"
                          aria-label="Unread message"
                        />
                      ) : null}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                compact
                icon={Mail}
                title="No messages yet"
                message="New contact form submissions will appear here."
              />
            )}
          </div>
        </section>

        <section className="adm-card">
          <div className="adm-card-head">
            <div>
              <h2 className="adm-card-title">Recent projects</h2>
              <p className="adm-card-sub">Your latest portfolio work</p>
            </div>
            <Link to="/admin/projects" className="adm-text-link">
              View all <ArrowRight size={14} />
            </Link>
          </div>
          <div className="adm-card-body is-flush">
            {stats.recentProjects.length ? (
              <ul className="adm-recent-projects">
                {stats.recentProjects.map((project) => (
                  <li key={project.id}>
                    <Link
                      to="/admin/projects"
                      className="adm-recent-project"
                    >
                      <span className="adm-project-thumb-sm">
                        {project.image ? (
                          <img
                            src={mediaUrl(project.image)}
                            alt={project.title || "Project thumbnail"}
                            loading="lazy"
                            decoding="async"
                          />
                        ) : (
                          <FolderKanban size={18} />
                        )}
                      </span>
                      <span className="adm-recent-project-copy">
                        <strong>{project.title}</strong>
                        <span>
                          {project.tag || "Project"} · {formatDate(project.createdAt)}
                        </span>
                      </span>
                      {project.liveUrl ? (
                        <ExternalLink
                          className="adm-recent-project-icon"
                          size={15}
                        />
                      ) : null}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                compact
                icon={FolderKanban}
                title="No projects yet"
                message="Add your first project to showcase your work."
              />
            )}
          </div>
        </section>
      </div>

      <div className="adm-dash-foot">
        <div className="adm-strength">
          <span className="adm-strength-label">Portfolio profile strength</span>
          <div className="adm-strength-track">
            <span style={{ width: `${stats.profileCompletion}%` }} />
          </div>
          <strong>{stats.profileCompletion}%</strong>
        </div>
        <Link to="/admin/about" className="adm-text-link">
          Complete your profile <ArrowRight size={14} />
        </Link>
      </div>
    </div>
  );
}
