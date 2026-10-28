import { useState } from "react";
import { get, post } from "../api.js";
import { Banner, Icon } from "../ui.jsx";
import { ThemeToggle } from "../ThemeToggle.jsx";

export default function Login({ onReady }) {
  const [email, setEmail] = useState("maya@northwindlabs.com");
  const [password, setPassword] = useState("ori-demo-14");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function finish(data) {
    localStorage.setItem("ori_token", data.token);
    onReady(await get("/api/me"));
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await finish(await post("/api/login", { email, password }));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function demo() {
    setBusy(true);
    setError("");
    try {
      await finish(await post("/api/demo", {}));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-shell">
      <section className="login-art">
        <div>
          <div className="brand" style={{ padding: 0, marginBottom: 28 }}>
            <span className="mark" aria-hidden>
              <Icon name="mark" size={18} />
            </span>
            <span>
              <strong>Ori</strong>
              <em>find the doc</em>
            </span>
          </div>
          <h1>Find the doc. Cite the source. Move on.</h1>
          <p>Built for product teams of 5–30. Drive, Notion, Slack — that is the whole product.</p>
        </div>
        <p className="login-quote">
          Northwind Labs demo. Maya is owner; Jules is admin. Password ori-demo-14.
        </p>
      </section>
      <section className="login-form">
        <ThemeToggle />
        <form className="login-card panel" onSubmit={submit}>
          <p className="kicker">Workspace access</p>
          <h2 className="page-title" style={{ fontSize: 32 }}>
            Sign in
          </h2>
          <p className="lede" style={{ marginBottom: 22 }}>
            Demo auth, not SSO. Jump in as Maya, or use any seeded Northwind account.
          </p>
          <label className="field">
            Email
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              required
              autoComplete="username"
            />
          </label>
          <label className="field">
            Password
            <span className="pw-wrap">
              <input
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                type={showPw ? "text" : "password"}
                required
                autoComplete="current-password"
              />
              <button
                type="button"
                className="icon-btn"
                onClick={() => setShowPw((v) => !v)}
                aria-label={showPw ? "Hide password" : "Show password"}
              >
                <Icon name={showPw ? "eyeOff" : "eye"} size={16} />
              </button>
            </span>
          </label>
          {error && <Banner kind="error">{error}</Banner>}
          <div className="row">
            <button className="btn" type="submit" disabled={busy}>
              {busy ? "Signing in…" : "Sign in"}
            </button>
            <button className="btn ghost" type="button" onClick={demo} disabled={busy}>
              Enter as Maya
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
