import { useState } from "react";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  FolderKanban,
  Loader2,
  LockKeyhole,
  Mail,
  Palette,
  ShieldCheck,
  Sparkles,
  Star,
} from "lucide-react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { useNoIndex } from "../hooks/useNoIndex";

export default function LoginPage() {
  useNoIndex();
  const { user, loading, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useDocumentTitle("Sign in");

  const from = location.state?.from;
  const destination =
    typeof from === "string" && from.startsWith("/admin") && from !== "/admin/login"
      ? from
      : "/admin";

  if (!loading && user) {
    return <Navigate to={destination} replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate(destination, { replace: true });
    } catch (loginError) {
      setError(loginError.message || "Unable to sign in. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="adm-login">
      <section className="adm-login-art" aria-hidden="true">
        <div className="adm-login-art-inner">
          <Link to="/" className="adm-login-back">
            <ArrowLeft size={15} />
            Back to portfolio
          </Link>

          <div className="adm-login-brand">
            <span className="adm-login-mark">DS</span>
            <span>
              <strong>Portfolio Admin</strong>
              <small>Content studio</small>
            </span>
          </div>

          <div className="adm-login-copy">
            <span className="adm-login-kicker">
              <Star size={13} fill="currentColor" />
              Private workspace
            </span>
            <h1>Your portfolio, in your hands.</h1>
            <p>
              Edit every section, publish projects and read new messages — all
              from one calm, focused dashboard.
            </p>
          </div>

          <div className="adm-login-features">
            <span>
              <FolderKanban size={17} /> Projects
            </span>
            <span>
              <Sparkles size={17} /> Skills
            </span>
            <span>
              <Mail size={17} /> Messages
            </span>
            <span>
              <Palette size={17} /> Theme
            </span>
          </div>

          <div className="adm-login-note">
            <ShieldCheck size={18} />
            <p>
              Protected by secure, HTTP-only sessions. Your admin routes are
              never public.
            </p>
          </div>
        </div>
        <span className="adm-login-sticker" aria-hidden="true">
          made with care
        </span>
      </section>

      <section className="adm-login-panel">
        <div className="adm-login-card">
          <div className="adm-login-heading">
            <span className="adm-login-mobile-mark">DS</span>
            <p className="adm-eyebrow">Welcome back</p>
            <h2>Sign in to your dashboard</h2>
            <p className="adm-login-sub">
              Use the admin account you configured for this portfolio.
            </p>
          </div>

          <form className="adm-login-form" onSubmit={handleSubmit}>
            <label className="adm-field">
              <span className="adm-label">Email address</span>
              <span className="adm-input-with-icon">
                <Mail aria-hidden="true" size={17} />
                <input
                  className="adm-input"
                  type="email"
                  name="email"
                  autoComplete="username"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  autoFocus
                />
              </span>
            </label>

            <label className="adm-field">
              <span className="adm-label">Password</span>
              <span className="adm-input-with-icon">
                <LockKeyhole aria-hidden="true" size={17} />
                <input
                  className="adm-input"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
                <button
                  type="button"
                  className="adm-password-toggle"
                  onClick={() => setShowPassword((current) => !current)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </span>
            </label>

            {error ? (
              <div className="adm-login-error" role="alert">
                {error}
              </div>
            ) : null}

            <button
              type="submit"
              className="adm-btn adm-btn-primary adm-login-submit"
              disabled={submitting || loading}
            >
              {submitting || loading ? (
                <Loader2 className="adm-spin" size={17} />
              ) : null}
              {submitting ? "Signing in…" : "Sign in"}
            </button>
          </form>

          <p className="adm-login-help">
            Lost access? Update <code>ADMIN_EMAIL</code> and{" "}
            <code>ADMIN_PASSWORD</code> in the project&apos;s{" "}
            <code>.env</code> file before the database is created, or reset the
            password from the server.
          </p>
        </div>

        <p className="adm-login-foot">
          <ShieldCheck size={14} /> Secure admin area
          <span aria-hidden="true">·</span>
          <Link to="/">Return to portfolio</Link>
        </p>
      </section>
    </div>
  );
}
