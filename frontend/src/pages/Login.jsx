import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import "./Auth.css";


const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3000";

export default function Login() {

  const location = useLocation();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { signIn } = useAuth();

  async function handleLogin(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);

    setError("");
    setSubmitting(true);

    try {
      const response = await fetch(`${API_BASE}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: fields.get("email"),
          password: fields.get("password"),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Login failed.");
      }

      signIn(result.token, result.user);

      navigate(result.user.role === "admin" ? "/admin" : "/explore", {
        replace: true,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="login-page">
      <h1>Sign in to TrekMate</h1>
      {location.state?.message && <p role="status">{location.state.message}</p>}
      <form onSubmit={handleLogin}>
        <label>
          Email
          <input name="email" type="email" autoComplete="username" required />
        </label>

        <label>
          Password
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
        </label>

        <button type="submit" disabled={submitting}>
          {submitting ? "Signing in…" : "Sign in"}
        </button>
    

        {error && <p role="alert">{error}</p>}
      </form>
      <p>New to TrekMate? <Link to="/register">Create an account</Link></p>
    </main>
  );
}