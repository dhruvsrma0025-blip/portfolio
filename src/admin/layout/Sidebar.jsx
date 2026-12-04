import { NavLink } from "react-router-dom";
import {
  BookOpen,
  ExternalLink,
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  Mail,
  Settings,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";
import { initials } from "../../lib/format";
import { mediaUrl } from "../../lib/api";

const navItems = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/about", label: "About", icon: UserRound },
  { to: "/admin/skills", label: "Skills", icon: Sparkles },
  { to: "/admin/education", label: "Education", icon: GraduationCap },
  { to: "/admin/projects", label: "Projects", icon: FolderKanban },
  { to: "/admin/blogs", label: "Blogs", icon: BookOpen },
  { to: "/admin/messages", label: "Contact Messages", icon: Mail, badge: true },
  { to: "/admin/settings", label: "Settings", icon: Settings },
  { to: "/admin/content", label: "Site Content", icon: LayoutTemplate },
];

export default function Sidebar({
  user,
  unread = 0,
  open = false,
  onClose,
  onLogout,
}) {
  return (
    <aside className={`adm-sidebar ${open ? "is-open" : ""}`.trim()}>
      <div className="adm-sidebar-head">
        <NavLink to="/admin" className="adm-brand" onClick={onClose}>
          <span className="adm-brand-avatar">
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
          <span className="adm-brand-copy">
            <span className="adm-brand-name">{user?.name || "Portfolio Admin"}</span>
            <span className="adm-brand-role">Portfolio Admin</span>
          </span>
        </NavLink>

        <button
          type="button"
          className="adm-sidebar-close"
          onClick={onClose}
          aria-label="Close navigation"
        >
          <X size={19} />
        </button>
      </div>

      <div className="adm-sidebar-status">
        <span className="adm-status-dot" aria-hidden="true" />
        <span>Signed in securely</span>
      </div>

      <nav className="adm-nav" aria-label="Admin sections">
        <p className="adm-nav-section">Workspace</p>
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onClose}
              className={({ isActive }) =>
                `adm-nav-link ${isActive ? "is-active" : ""}`.trim()
              }
            >
              <Icon aria-hidden="true" size={19} strokeWidth={1.8} />
              <span>{item.label}</span>
              {item.badge && unread > 0 ? (
                <span className="adm-nav-badge">{unread > 99 ? "99+" : unread}</span>
              ) : null}
            </NavLink>
          );
        })}
      </nav>

      <div className="adm-sidebar-foot">
        <a
          className="adm-sidebar-site"
          href="/"
          target="_blank"
          rel="noreferrer"
        >
          <ExternalLink aria-hidden="true" size={16} />
          View live portfolio
        </a>

        <button
          type="button"
          className="adm-logout"
          onClick={onLogout}
          aria-label="Log out of the admin panel"
        >
          <span className="adm-logout-icon">
            <LogOut aria-hidden="true" size={18} />
          </span>
          <span className="adm-logout-copy">
            <span>Logout</span>
            <small>End this admin session</small>
          </span>
        </button>
      </div>
    </aside>
  );
}
