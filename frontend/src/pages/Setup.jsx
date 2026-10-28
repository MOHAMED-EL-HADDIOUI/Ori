import { useEffect, useState } from "react";
import { get, post } from "../api.js";
import { Banner, Icon, PageHeader, Skeleton } from "../ui.jsx";
import { useNavigate } from "react-router-dom";

export default function Setup() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const nav = useNavigate();

  async function load() {
    try {
      const d = await get("/api/setup");
      setData(d);
      setName(d.workspace?.name || "");
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function toggle(id) {
    await post(`/api/connectors/${id}/toggle`, {});
    load();
  }

  async function markDone() {
    await post("/api/setup/progress", { step: 4, done: true });
    nav("/");
  }

  if (!data && !error) return <Skeleton rows={6} />;

  const doneCount = data?.steps?.filter((s) => s.done).length || 0;
  const total = data?.steps?.length || 4;

  return (
    <>
      <PageHeader
        kicker="Onboarding"
        title="Four steps. Then ask."
        lede="Progress is stored on the server. You can leave and come back. You do not need every connector to start."
        actions={
          data && (
            <div className="stat-card">
              <div className="stat">
                {doneCount}/{total}
              </div>
              <p className="muted">steps complete</p>
            </div>
          )
        }
      />
      {error && <Banner kind="error">{error}</Banner>}
      {data && (
        <>
          <div className="progress" aria-hidden>
            <span style={{ width: `${(doneCount / total) * 100}%` }} />
          </div>
          <form
            className="panel"
            style={{ marginBottom: 16 }}
            onSubmit={async (e) => {
              e.preventDefault();
              await post("/api/setup/workspace", { name });
              load();
            }}
          >
            <h3>Workspace</h3>
            <p className="muted">Confirm the team name. Progress is stored on the server.</p>
            <div className="row">
              <input value={name} onChange={(e) => setName(e.target.value)} aria-label="Workspace name" required />
              <button className="btn" type="submit">
                Save name
              </button>
            </div>
          </form>
          <ol className="steps" style={{ marginTop: 18 }}>
            {data.steps.map((s) => (
              <li key={s.id} className={s.done ? "done" : ""}>
                <div>
                  <h3>{s.title}</h3>
                  <p className="muted">{s.detail}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="grid-3" style={{ marginTop: 18 }}>
            {data.connectors.map((c) => (
              <article key={c.id} className="panel">
                <div className={c.status === "connected" ? "status" : "status off"}>
                  {c.status} · {c.mode}
                </div>
                <h3>{c.name}</h3>
                <button type="button" className="btn ghost sm" onClick={() => toggle(c.id)}>
                  <Icon name="plug" size={14} />
                  {c.status === "connected" ? "Disconnect" : "Connect demo"}
                </button>
              </article>
            ))}
          </div>
          <p className="muted" style={{ marginTop: 16 }}>
            {data.indexed} documents in the index.
          </p>
          <div className="row" style={{ marginTop: 8 }}>
            <button type="button" className="btn" onClick={markDone}>
              <Icon name="search" size={15} />
              Test Ori on Ask
            </button>
            <button type="button" className="btn ghost" onClick={markDone}>
              Skip remaining steps
            </button>
          </div>
        </>
      )}
    </>
  );
}
