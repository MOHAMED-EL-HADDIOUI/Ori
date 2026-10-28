import { useEffect, useState } from "react";
import { get, post } from "../api.js";
import { Banner, Confirm, Empty, Icon, PageHeader, Skeleton } from "../ui.jsx";

const WEIGHT_LABELS = {
  titleWeight: "Title weight",
  recencyBoost: "Recency boost",
  slackPenalty: "Slack penalty",
  maxResults: "Max results",
};

export default function Admin() {
  const [data, setData] = useState(null);
  const [cfg, setCfg] = useState(null);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);
  const [days, setDays] = useState(90);
  const [purgeOpen, setPurgeOpen] = useState(false);
  const [settings, setSettings] = useState(null);
  const [articles, setArticles] = useState([]);
  const [articleForm, setArticleForm] = useState({ title: "", category: "General", body: "", published: false });
  const [articleBusy, setArticleBusy] = useState(false);

  async function load() {
    try {
      const [d, persisted, help] = await Promise.all([get("/api/admin"), get("/api/admin/settings"), get("/api/admin/help-articles")]);
      setData(d);
      setCfg(d.searchConfig);
      setDays(d.team?.queryRetainD || 90);
      setSettings(persisted.settings);
      setArticles(help.items);
    } catch (e) {
      setErr(e.message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  if (!data || !cfg || !settings) {
    return err ? <Banner kind="error">{err}</Banner> : <Skeleton rows={6} />;
  }

  return (
    <>
      <PageHeader
        kicker="Owner / admin"
        title="Workspace admin"
        lede="Ranking weights and exports persist. Latency is from the query log — empty until someone asks."
      />
      {msg && <Banner kind="ok">{msg}</Banner>}
      <div className="grid-3">
        <article className="panel stat-card">
          <p className="kicker">Index</p>
          <div className="stat">{data.indexed}</div>
          <p className="muted">documents</p>
        </article>
        <article className="panel stat-card">
          <p className="kicker">Latency p50</p>
          <div className="stat">{data.latency.p50 ?? "—"}</div>
          <p className="muted">{data.latency.samples} samples</p>
        </article>
        <article className="panel stat-card">
          <p className="kicker">Plan</p>
          <div className="stat">{data.subscription?.seats}</div>
          <p className="muted">
            {data.subscription?.status} · {data.subscription?.annual ? "annual" : "monthly"}
          </p>
        </article>
      </div>
      <form
        className="panel"
        style={{ marginTop: 16 }}
        onSubmit={async (e) => {
          e.preventDefault();
          setSaving(true);
          try {
            await post("/api/admin/search-config", cfg);
            setMsg("Search config saved.");
            load();
          } finally {
            setSaving(false);
          }
        }}
      >
        <h3>Search weights</h3>
        <div className="grid-3">
          {["titleWeight", "recencyBoost", "slackPenalty", "maxResults"].map((k) => (
            <label key={k} className="field">
              {WEIGHT_LABELS[k]}
              <input
                type="number"
                step="0.1"
                value={cfg[k]}
                onChange={(e) => setCfg({ ...cfg, [k]: Number(e.target.value) })}
              />
            </label>
          ))}
        </div>
        <button className="btn" type="submit" disabled={saving}>
          <Icon name="check" size={15} />
          {saving ? "Saving…" : "Save weights"}
        </button>
      </form>
      <form
        className="panel"
        style={{ marginTop: 16 }}
        onSubmit={async (e) => {
          e.preventDefault();
          setSaving(true);
          try {
            const saved = await post("/api/admin/settings", settings);
            setSettings(saved);
            setMsg("Workspace settings saved.");
          } catch (e) {
            setErr(e.message);
          } finally {
            setSaving(false);
          }
        }}
      >
        <h3>Workspace policies</h3>
        <p className="muted">These server-enforced limits apply to new invitations and scheduled connector runs.</p>
        <div className="grid-3">
          <label className="field">Invite expiry (days)<input type="number" min="1" max="30" value={settings.inviteExpiryDays} onChange={(e) => setSettings({ ...settings, inviteExpiryDays: Number(e.target.value) })} /></label>
          <label className="field">Seat limit<input type="number" min="5" max="30" value={settings.seatLimit} onChange={(e) => setSettings({ ...settings, seatLimit: Number(e.target.value) })} /></label>
          <label className="field">Sync interval (minutes)<input type="number" min="0" max="1440" value={settings.syncIntervalM} onChange={(e) => setSettings({ ...settings, syncIntervalM: Number(e.target.value) })} /></label>
        </div>
        <div className="row" style={{ marginBottom: 14 }}>
          <label className="check"><input type="checkbox" checked={settings.aiEnabled} onChange={(e) => setSettings({ ...settings, aiEnabled: e.target.checked })} /> Allow optional AI answers</label>
          <label className="check"><input type="checkbox" checked={settings.supportEnabled} onChange={(e) => setSettings({ ...settings, supportEnabled: e.target.checked })} /> Enable Ori Help</label>
        </div>
        <button className="btn" type="submit" disabled={saving}>{saving ? "Saving…" : "Save workspace policies"}</button>
      </form>
      <section className="panel" style={{ marginTop: 16 }}>
        <h3>Ori Help articles</h3>
        <p className="muted">These articles are stored in the database. Publish an article to make it available to the public Help widget.</p>
        <form onSubmit={async (e) => {
          e.preventDefault();
          setArticleBusy(true);
          try {
            await post("/api/admin/help-articles", articleForm);
            setArticleForm({ title: "", category: "General", body: "", published: false });
            setMsg("Help article created.");
            load();
          } catch (e) { setErr(e.message); } finally { setArticleBusy(false); }
        }}>
          <div className="grid-3">
            <label className="field">Title<input required value={articleForm.title} onChange={(e) => setArticleForm({ ...articleForm, title: e.target.value })} /></label>
            <label className="field">Category<input value={articleForm.category} onChange={(e) => setArticleForm({ ...articleForm, category: e.target.value })} /></label>
            <label className="check"><input type="checkbox" checked={articleForm.published} onChange={(e) => setArticleForm({ ...articleForm, published: e.target.checked })} /> Publish immediately</label>
          </div>
          <label className="field">Article content<textarea required minLength="20" rows="5" value={articleForm.body} onChange={(e) => setArticleForm({ ...articleForm, body: e.target.value })} /></label>
          <button className="btn" type="submit" disabled={articleBusy}>{articleBusy ? "Creating…" : "Create article"}</button>
        </form>
        <div className="table-wrap" style={{ marginTop: 18, border: 0 }}>
          <table className="table"><thead><tr><th>Title</th><th>Category</th><th>Status</th><th>Version</th></tr></thead><tbody>
            {articles.map((article) => <tr key={article.id}><td>{article.title}</td><td>{article.category}</td><td>{article.published ? "Published" : "Draft"}</td><td>{article.version}</td></tr>)}
          </tbody></table>
        </div>
      </section>
      <div className="panel" style={{ marginTop: 16 }}>
        <h3>Audit</h3>
        {data.audits.length === 0 ? (
          <Empty title="No admin actions yet" body="Connectors, invites, and config changes land here." icon="shield" />
        ) : (
          <div className="table-wrap" style={{ border: 0 }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Action</th>
                  <th>Resource</th>
                  <th>When</th>
                </tr>
              </thead>
              <tbody>
                {data.audits.map((a) => (
                  <tr key={a.id}>
                    <td>{a.action}</td>
                    <td>{a.resource}</td>
                    <td>{String(a.at).slice(0, 19)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {data.role === "owner" && (
      <button
        type="button"
        className="btn ghost"
        style={{ marginTop: 16 }}
        onClick={async () => {
          const exp = await get("/api/admin/export");
          const blob = new Blob([JSON.stringify(exp, null, 2)], { type: "application/json" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = "ori-workspace-export.json";
          a.click();
          URL.revokeObjectURL(url);
          setMsg(`Export ${exp.documents.length} docs, ${exp.members.length} members.`);
        }}
      >
        <Icon name="download" size={15} />
        Export workspace JSON
      </button>
      )}
      <form
        className="panel"
        style={{ marginTop: 16 }}
        onSubmit={async (e) => {
          e.preventDefault();
          const r = await post("/api/admin/retention", { queryRetainD: days });
          setMsg(`Retention set to ${r.queryRetainD} days. Purged ${r.purged} old queries.`);
          load();
        }}
      >
        <h3>Query retention</h3>
        <p className="muted">Older query logs are deleted when you save. Detection of secrets is not perfect — use purge for restricted docs.</p>
        <label className="field">
          Days to keep
          <input type="number" min="7" max="365" value={days} onChange={(e) => setDays(Number(e.target.value))} />
        </label>
        <button className="btn" type="submit">
          Save retention
        </button>
      </form>
      {data.role === "owner" && (
      <button type="button" className="btn danger" style={{ marginTop: 16 }} onClick={() => setPurgeOpen(true)}>
        Purge deleted and restricted docs
      </button>
      )}
      {purgeOpen && (
        <Confirm
          title="Purge restricted documents?"
          body="Deleted, restricted, and redacted documents lose their body text and stay out of search."
          confirm="Purge"
          onNo={() => setPurgeOpen(false)}
          onYes={async () => {
            const r = await post("/api/admin/purge", {});
            setPurgeOpen(false);
            setMsg(`Purged ${r.purged} documents.`);
            load();
          }}
        />
      )}
    </>
  );
}
