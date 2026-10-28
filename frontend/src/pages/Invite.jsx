import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { get, post } from "../api.js";
import { Banner, Icon } from "../ui.jsx";
import { ThemeToggle } from "../ThemeToggle.jsx";

export default function Invite({ onReady }) {
  const { token } = useParams();
  const [info, setInfo] = useState(null);
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    get(`/api/invite/${token}`)
      .then(setInfo)
      .catch((e) => setError(e.message));
  }, [token]);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const data = await post("/api/invite/accept", { token, name, password });
      localStorage.setItem("ori_token", data.token);
      onReady(await get("/api/me"));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-shell">
      <section className="login-form" style={{ margin: "auto" }}>
        <ThemeToggle />
        <form className="login-card panel" onSubmit={submit}>
          <p className="kicker">Invite</p>
          <h2 className="page-title" style={{ fontSize: 32 }}>
            Join {info?.team || "the workspace"}
          </h2>
          <p className="lede">{info ? `${info.email} · ${info.role}` : "Checking invite…"}</p>
          <label className="field">
            Name
            <input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} />
          </label>
          <label className="field">
            Password
            <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" required minLength={8} />
          </label>
          {error && <Banner kind="error">{error}</Banner>}
          <button className="btn" type="submit" disabled={busy || !info}>
            <Icon name="check" size={15} />
            {busy ? "Joining…" : "Accept invite"}
          </button>
          <p className="muted" style={{ marginTop: 12 }}>
            Already on the team? Use your existing password.
          </p>
        </form>
      </section>
    </div>
  );
}
