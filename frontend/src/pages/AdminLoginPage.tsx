import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAdminAuth } from "../context/adminAuth";

interface LoginLocationState {
  from?: string;
}

export function AdminLoginPage() {
  const { login, user, isCheckingSession } = useAdminAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state as LoginLocationState | null;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  if (isCheckingSession) {
    return <div className="page-container loading-state">Restoring session...</div>;
  }

  if (user) {
    return <Navigate to={state?.from || "/admin/orders"} replace />;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    const formData = new FormData(event.currentTarget);

    try {
      await login(
        String(formData.get("username") ?? "").trim(),
        String(formData.get("password") ?? "")
      );
      navigate(state?.from || "/admin/orders", { replace: true });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="page-container page-section login-section">
      <form className="panel login-card" onSubmit={submit}>
        <span className="eyebrow">Sign in</span>
        <h1>Admin/Staff</h1>
        <p>Sign in to manage orders and products.</p>
        <label className="field">
          <span>Username</span>
          <input name="username" autoComplete="username" required />
        </label>
        <div className="field">
          <label htmlFor="admin-password">Password</label>
          <div className="password-input-wrapper">
            <input
              id="admin-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
            />
            <button
              className="password-visibility-toggle"
              type="button"
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              onClick={() => setShowPassword((visible) => !visible)}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                {showPassword ? (
                  <>
                    <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
                    <circle cx="12" cy="12" r="2.5" />
                  </>
                ) : (
                  <>
                    <path d="M3 3l18 18" />
                    <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                    <path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c5.5 0 9 7 9 7a15.4 15.4 0 0 1-3.4 4.1" />
                    <path d="M6.2 6.2C4.1 7.7 3 12 3 12s3.5 7 9 7a10.7 10.7 0 0 0 4.2-.9" />
                  </>
                )}
              </svg>
            </button>
          </div>
        </div>
        {error && <div className="alert alert-error" role="alert">{error}</div>}
        <button className="button button-wide" type="submit" disabled={loading}>
          {loading ? "Signing in..." : "Sign in"}
        </button>
        <Link className="text-link login-back" to="/">Return to store</Link>
      </form>
    </section>
  );
}
