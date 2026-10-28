import { useEffect, useState } from "react";
import { get, post } from "../api.js";
import { Banner, Confirm, Empty, PageHeader, Skeleton } from "../ui.jsx";

export default function PlatformAdmin() {
  const [data, setData] = useState(null);
  const [workspaces, setWorkspaces] = useState([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(null);

  async function load(q = query) {
    try {
      const [overview, list] = await Promise.all([get("/api/platform/overview?days=30"), get(`/api/platform/workspaces?q=${encodeURIComponent(q)}`)]);
      setData(overview);
      setWorkspaces(list.items);
    } catch (err) { setError(err.message); }
  }

  useEffect(() => { load(); }, []);
  if (!data) return error ? <Banner kind="error">{error}</Banner> : <Skeleton rows={6} />;
  const metricList = [
    ["Organizations", data.metrics.organizations], ["Active workspaces", data.metrics.activeWorkspaces], ["Users", data.metrics.users], ["Active sessions", data.metrics.activeSessions], ["Indexed docs", data.metrics.indexedDocuments], ["Failed syncs", data.metrics.failedJobs], ["Searches / 30d", data.metrics.searches], ["Empty searches", data.metrics.emptySearches],
  ];
  return <>
    <PageHeader kicker="Platform administrator" title="Platform operations" lede="Cross-workspace metrics and account lifecycle controls. Access is limited to explicitly flagged platform administrators." />
    {error && <Banner kind="error">{error}</Banner>}
    <div className="grid-3">{metricList.map(([label, value]) => <article className="panel stat-card" key={label}><p className="kicker">{label}</p><div className="stat">{value}</div><p className="muted">last 30 days where applicable</p></article>)}</div>
    <section className="panel" style={{ marginTop: 16 }}>
      <h3>Organizations</h3>
      <form className="row" onSubmit={(e) => { e.preventDefault(); load(); }}>
        <input className="search-field" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name or slug" aria-label="Search workspaces" />
        <button className="btn" type="submit">Search</button>
      </form>
      {workspaces.length ? <div className="table-wrap"><table className="table"><thead><tr><th>Workspace</th><th>Status</th><th>Members</th><th>Documents</th><th>Action</th></tr></thead><tbody>{workspaces.map((workspace) => <tr key={workspace.id}><td><strong>{workspace.name}</strong><br /><span className="muted">{workspace.slug}</span></td><td>{workspace.status}</td><td>{workspace.members}</td><td>{workspace.documents}</td><td><button className="btn ghost sm" type="button" onClick={() => setPending(workspace)}>{workspace.status === "active" ? "Suspend" : "Reactivate"}</button></td></tr>)}</tbody></table></div> : <Empty title="No workspaces found" body="Change the search terms and try again." />}
    </section>
    <section className="panel" style={{ marginTop: 16 }}><h3>Recent administrative events</h3>{data.audits.length ? <div className="table-wrap"><table className="table"><thead><tr><th>When</th><th>Actor</th><th>Workspace</th><th>Action</th></tr></thead><tbody>{data.audits.map((audit) => <tr key={audit.id}><td>{String(audit.at).slice(0, 19)}</td><td>{audit.actor}</td><td>{audit.workspace}</td><td>{audit.action}</td></tr>)}</tbody></table></div> : <Empty title="No administrative events" />}</section>
    {pending && <Confirm title={`${pending.status === "active" ? "Suspend" : "Reactivate"} ${pending.name}?`} body="This is an audited platform-level action. Suspended workspaces cannot create authenticated sessions." confirm={pending.status === "active" ? "Suspend workspace" : "Reactivate workspace"} onNo={() => setPending(null)} onYes={async () => { try { await post(`/api/platform/workspaces/${pending.id}/status`, { status: pending.status === "active" ? "suspended" : "active" }); setPending(null); load(); } catch (err) { setError(err.message); } }} />}
  </>;
}
