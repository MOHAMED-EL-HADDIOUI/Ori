import { useEffect, useState } from "react";
import { get, post } from "../api.js";
import { Banner, Confirm, Empty, Icon, PageHeader, Skeleton } from "../ui.jsx";

export default function Team({ role }) {
  const [team, setTeam] = useState(null);
  const [log, setLog] = useState(null);
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [q, setQ] = useState("");
  const [removeWho, setRemoveWho] = useState(null);
  const [inviting, setInviting] = useState(false);
  const [via, setVia] = useState("");
  const [logUser, setLogUser] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const canAdmin = role === "owner" || role === "admin";
  const isOwner = role === "owner";

  async function load() {
    try {
      setTeam(await get("/api/team"));
      if (canAdmin) {
        try {
          const qs = new URLSearchParams();
          if (via) qs.set("via", via);
          if (logUser) qs.set("user", logUser);
          if (from) qs.set("from", from);
          if (to) qs.set("to", to);
          const qstr = qs.toString();
          setLog(await get(`/api/log${qstr ? `?${qstr}` : ""}`));
        } catch {
          setLog(null);
        }
      }
    } catch (e) {
      setErr(e.message);
    }
  }

  useEffect(() => {
    load();
  }, [role, via, logUser, from, to]);

  async function invite(e) {
    e.preventDefault();
    setInviting(true);
    try {
      const row = await post("/api/team/invite", { email, role: "member" });
      const link = `${window.location.origin}${row.path || `/invite/${row.token}`}`;
      setMsg(`Invite created. Share ${link} — no email sent.`);
      setErr("");
      setEmail("");
      load();
    } catch (error) {
      setErr(error.message);
    } finally {
      setInviting(false);
    }
  }

  const people = (team?.people || []).filter((p) =>
    `${p.name} ${p.email} ${p.role}`.toLowerCase().includes(q.toLowerCase())
  );

  if (!team && !err) return <Skeleton rows={5} />;

  return (
    <>
      <PageHeader
        kicker="Directory"
        title={team ? `${team.name}` : "Your team"}
        lede="Capacity 5–30. Pending invites count toward the cap. Query logs are admin-only."
        actions={
          team && (
            <div className="stat-card">
              <div className="stat">{team.size} / 30</div>
              <p className="muted">seats used</p>
            </div>
          )
        }
      />
      {err && <Banner kind="error">{err}</Banner>}
      {msg && <Banner kind="ok">{msg}</Banner>}
      <input
        className="search-field"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Filter people"
        aria-label="Filter people"
        style={{ marginBottom: 16, maxWidth: 320 }}
      />
      {people.length === 0 ? (
        <Empty title="No people match" body="Clear the filter to see the full directory." icon="users" />
      ) : (
        <div className="grid-3">
          {people.map((p) => (
            <article key={p.id} className="panel">
              <div className="person">
                <div className="avatar">{p.name.slice(0, 1)}</div>
                <div>
                  <h3>{p.name}</h3>
                  <p className="muted">
                    {p.role} · {p.status}
                    {p.joinedAt ? ` · joined ${String(p.joinedAt).slice(0, 10)}` : ""}
                  </p>
                </div>
              </div>
              <div className="meta-row">
                <span>{p.slack}</span>
                <span>{p.email}</span>
              </div>
              <div className="row">
                {isOwner && p.status === "active" && (
                  <select
                    aria-label={`Role for ${p.name}`}
                    value={p.role}
                    onChange={async (e) => {
                      try {
                        await post("/api/team/role", { userId: p.id, role: e.target.value });
                        setErr("");
                        load();
                      } catch (error) {
                        setErr(error.message);
                        load();
                      }
                    }}
                  >
                    <option value="member">member</option>
                    <option value="admin">admin</option>
                    <option value="owner">owner</option>
                  </select>
                )}
                {canAdmin && p.status === "active" && (
                  <button type="button" className="btn ghost sm" onClick={() => setRemoveWho(p)}>
                    Remove
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
      {canAdmin && (
        <form className="panel" style={{ marginTop: 18 }} onSubmit={invite}>
          <h3>Invite</h3>
          <p className="muted">No mailer configured — the token is shown here.</p>
          <div className="row">
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              required
              placeholder="nina@studio.dev"
              aria-label="Invite email"
            />
            <button className="btn" type="submit" disabled={inviting}>
              <Icon name="plus" size={14} />
              {inviting ? "Creating…" : "Create invite"}
            </button>
          </div>
        </form>
      )}
      {canAdmin && (team?.invites || []).length > 0 && (
        <section className="answer-wrap">
          <div className="panel">
            <h3>Pending invites</h3>
            <p className="muted">No email is sent. Share the token locally.</p>
            <div className="table-wrap" style={{ border: 0 }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Link</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {(team?.invites || []).map((i) => (
                    <tr key={i.id}>
                      <td>{i.email}</td>
                      <td>{i.role}</td>
                      <td>
                        <button
                          type="button"
                          className="linkish"
                          onClick={async () => {
                            const link = `${window.location.origin}/invite/${i.token}`;
                            await navigator.clipboard.writeText(link);
                            setMsg(`Copied invite for ${i.email}.`);
                          }}
                        >
                          Copy invite link
                        </button>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn ghost sm"
                          onClick={async () => {
                            await post("/api/team/invite/revoke", { id: i.id });
                            load();
                          }}
                        >
                          Revoke
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}
      {log && (
        <section className="answer-wrap">
          <div className="panel">
            <h3>Query log · {log.total}</h3>
            <div className="filters" style={{ marginTop: 0, marginBottom: 12 }}>
              {["", "web", "slack"].map((v) => (
                <button
                  key={v || "all"}
                  type="button"
                  className={via === v ? "chip on" : "chip"}
                  onClick={() => setVia(v)}
                >
                  {v || "all"}
                </button>
              ))}
              <input
                className="search-field"
                value={logUser}
                onChange={(e) => setLogUser(e.target.value)}
                placeholder="Filter by user"
                aria-label="Filter query log by user"
                style={{ maxWidth: 180 }}
              />
              <input type="date" className="search-field" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From date" />
              <input type="date" className="search-field" value={to} onChange={(e) => setTo(e.target.value)} aria-label="To date" />
            </div>
            {(log.items || []).length === 0 ? (
              <Empty title="No queries yet" body="Ask from the home page or /ori." icon="search" />
            ) : (
              <div className="table-wrap" style={{ border: 0 }}>
                <table className="table">
                  <thead>
                    <tr>
                      <th>Query</th>
                      <th>Who</th>
                      <th>Via</th>
                      <th>Hits</th>
                      <th>ms</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(log.items || []).map((row) => (
                      <tr key={row.id}>
                        <td>{row.query}</td>
                        <td>{row.user || "—"}</td>
                        <td>{row.via}</td>
                        <td>{row.hits}</td>
                        <td>{row.tookMs}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      )}
      {removeWho && (
        <Confirm
          title={`Remove ${removeWho.name}?`}
          body="They lose workspace access. You can invite them again later."
          confirm="Remove"
          onNo={() => setRemoveWho(null)}
          onYes={async () => {
            await post("/api/team/remove", { userId: removeWho.id });
            setRemoveWho(null);
            load();
          }}
        />
      )}
    </>
  );
}
