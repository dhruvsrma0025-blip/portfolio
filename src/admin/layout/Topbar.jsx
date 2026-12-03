import { Link, useLocation } from "react-router-dom";
import { Bell, ExternalLink, Menu } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { initials } from "../../lib/format";
import { mediaUrl } from "../../lib/api";

const titles = {
  "/admin": { eyebrow: "Overview", title: "Dashboard" },
  "/admin/about": { eyebrow: "Portfolio content", title: "About" },
  "/admin/skills": { eyebrow: "Portfolio content", title: "Skills" },
  "/admin/education": { eyebrow: "Portfolio content", title: "Education" },
  "/admin/projects": { eyebrow: "Portfolio content", title: "Projects" },
  "/admin/messages": { eyebrow: "Inbox", title: "Contact Messages" },
  "/admin/settings": { eyebrow: "Workspace", title: "Settings" },
};

export default function Topbar({ onMenu, unread = 0 }) {
  const location = useLocation();
  const { user } = useAuth();
  const meta = titles[location.pathname] || {
    eyebrow: "Admin",
    title: "Dashboard",
  };

  return (
    <header className="adm-topbar">
      <div className="adm-topbar-left">
        <button
          type="button"
          className="adm-menu-btn"
          onClick={onMenu}
          aria-label="Open navigation"
        >
          <Menu size={20} />
        </button>
        <div className="adm-topbar-title">
          <span className="adm-topbar-eyebrow">{meta.eyebrow}</span>
          <h1>{meta.title}</h1>
        </div>
      </div>

      <div className="adm-topbar-actions">
        <a
          className="adm-btn adm-btn-ghost adm-btn-sm adm-view-site"
          href="/"
          target="_blank"
          rel="noreferrer"
        >
          <ExternalLink size={15} />
          <span>View site</span>
        </a>

        <Link
          to="/admin/messages"
          className="adm-icon-btn adm-notify"
          aria-label={
            unread > 0
              ? `Contact messages, ${unread} unread`
              : "Contact messages"
          }
        >
          <Bell size={18} />
          {unread > 0 ? (
            <span className="adm-notify-dot">{unread > 9 ? "9+" : unread}</span>
          ) : null}
        </Link>

        <Link to="/admin/settings" className="adm-user-chip">
          <span className="adm-user-avatar">
            {user?.avatarUrl ? (
              <img
                src={mediaUrl(user.avatarUrl)}
                alt={`${user?.name || "Admin"} avatar`}
                loading="lazy"
                decoding="async"
              />
            ) : (
              <span>{initials(user?.name || "Admin")}</span>
            )}
          </span>
          <span className="adm-user-copy">
            <span>{user?.name || "Admin"}</span>
            <small>Administrator</small>
          </span>
        </Link>
      </div>
    </header>
  );
}
