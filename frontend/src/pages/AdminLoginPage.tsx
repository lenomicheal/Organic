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
        <label className="field">
          <span>Password</span>
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
        </label>
        {error && <div className="alert alert-error" role="alert">{error}</div>}
        <button className="button button-wide" type="submit" disabled={loading}>
          {loading ? "Signing in..." : "Sign in"}
        </button>
        <Link className="text-link login-back" to="/">Return to store</Link>
      </form>
    </section>
  );
}
