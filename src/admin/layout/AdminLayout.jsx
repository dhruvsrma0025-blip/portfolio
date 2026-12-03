import { useCallback, useEffect, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { api } from "../../lib/api";
import { ConfirmDialog } from "../components/Modal";
import { useToast } from "../components/Toast";
import { useNoIndex } from "../hooks/useNoIndex";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";

export default function AdminLayout() {
  useNoIndex();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [unread, setUnread] = useState(0);

  const refreshUnread = useCallback(async () => {
    try {
      const stats = await api.get("/admin/stats");
      setUnread(stats?.counts?.unreadMessages || 0);
    } catch {
      // A failed badge refresh should never interrupt the current page.
    }
  }, []);

  useEffect(() => {
    refreshUnread();
  }, [refreshUnread, location.pathname]);

  useEffect(() => {
    const onMessagesUpdated = () => refreshUnread();
    window.addEventListener("admin:messages-updated", onMessagesUpdated);
    const timer = window.setInterval(refreshUnread, 60_000);
    return () => {
      window.removeEventListener("admin:messages-updated", onMessagesUpdated);
      window.clearInterval(timer);
    };
  }, [refreshUnread]);

  useEffect(() => {
    setSidebarOpen(false);
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [location.pathname]);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await logout();
      toast.success("You have been signed out.");
      navigate("/admin/login", { replace: true });
    } catch {
      toast.error("Could not sign out. Please try again.");
    } finally {
      setLoggingOut(false);
      setLogoutOpen(false);
    }
  }

  return (
    <div className="adm-shell">
      <button
        type="button"
        className={`adm-sidebar-overlay ${sidebarOpen ? "is-open" : ""}`.trim()}
        onClick={() => setSidebarOpen(false)}
        aria-label="Close navigation overlay"
        tabIndex={sidebarOpen ? 0 : -1}
      />

      <Sidebar
        user={user}
        unread={unread}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onLogout={() => setLogoutOpen(true)}
      />

      <div className="adm-main">
        <Topbar onMenu={() => setSidebarOpen(true)} unread={unread} />
        <main className="adm-content">
          <Outlet />
        </main>
        <footer className="adm-footer">
          <span>Portfolio Admin</span>
          <span className="adm-footer-dot" aria-hidden="true">
            ·
          </span>
          <span>Changes are saved to your portfolio database</span>
        </footer>
      </div>

      <ConfirmDialog
        open={logoutOpen}
        title="Log out of the admin panel?"
        message="You will need to sign in again to manage your portfolio. Any unsaved edits on this page will be lost."
        confirmLabel={loggingOut ? "Logging out…" : "Yes, log out"}
        cancelLabel="Stay signed in"
        tone="danger"
        loading={loggingOut}
        onConfirm={handleLogout}
        onClose={() => setLogoutOpen(false)}
      />
    </div>
  );
}
