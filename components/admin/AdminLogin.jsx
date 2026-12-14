"use client";

import { useState } from "react";

export default function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error || "Unable to sign in.");
        return;
      }
      window.location.assign("/admin");
    } catch {
      setError("Connection problem. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="admin-shell admin-login-shell">
      <a className="admin-back-link eyebrow" href="/">← Back to portfolio</a>
      <section className="admin-login-card">
        <p className="eyebrow muted">Portfolio CMS · Secure access</p>
        <h1 className="display">Admin<br />Login</h1>
        <form className="admin-form" onSubmit={submit}>
          <label className="admin-field">
            <span className="eyebrow muted">Email</span>
            <input
              type="email"
              name="email"
              autoComplete="username"
              value={email}
              onChange={event => setEmail(event.target.value)}
              maxLength={254}
              required
            />
          </label>
          <label className="admin-field">
            <span className="eyebrow muted">Password</span>
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              value={password}
              onChange={event => setPassword(event.target.value)}
              maxLength={256}
              required
            />
          </label>
          {error && <p className="admin-notice error" role="alert">{error}</p>}
          <button className="admin-button primary" type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </section>
    </main>
  );
}
