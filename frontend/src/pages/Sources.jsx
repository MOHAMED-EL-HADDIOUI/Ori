import { useEffect, useState } from "react";
import { get, post } from "../api.js";
import { Banner, Confirm, Drawer, Empty, Icon, PageHeader, Skeleton, Toast } from "../ui.jsx";

export default function Sources({ role }) {
  const [list, setList] = useState([]);
  const [catalog, setCatalog] = useState({ items: [], total: 0 });
  const [filter, setFilter] = useState("");
  const [q, setQ] = useState("");
  const [owner, setOwner] = useState("");
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState("updatedOn");
  const [error, setError] = useState("");
  const [open, setOpen] = useState(null);
  const [pending, setPending] = useState(null);
  const [toast, setToast] = useState("");
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState("");
  const [showNoteForm, setShowNoteForm] = useState(false);
  const [noteTitle, setNoteTitle] = useState("");
  const [noteBody, setNoteBody] = useState("");
  const [noteOwner, setNoteOwner] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [pendingNote, setPendingNote] = useState(null);

  async function load(source = filter, title = q, who = owner, pg = page, sortBy = sort) {
    try {
      setList(await get("/api/connectors"));
      const qs = new URLSearchParams();
      if (source) qs.set("source", source);
      if (title) qs.set("q", title);
      if (who) qs.set("owner", who);
      qs.set("sort", sortBy);
      qs.set("page", String(pg));
      qs.set("pageSize", "20");
      setCatalog(await get(`/api/catalog?${qs}`));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const oauth = params.get("oauth");
    const source = params.get("source");
    if (oauth === "ok") setToast(`${source || "Source"} connected`);
    if (oauth === "error") setError("OAuth failed. Stay in labeled demo mode or retry with credentials.");
    if (oauth) window.history.replaceState({}, "", "/sources");
    load();
  }, []);

  async function toggle(id) {
    setPending(null);
    try {
      await post(`/api/connectors/${id}/toggle`, {});
      setToast("Connection updated");
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function startOauth(id) {
    try {
      const data = await get(`/api/connectors/${id}/oauth/start`);
      window.location.href = data.url;
    } catch (err) {
      setError(err.message);
    }
  }

  async function sync(id) {
    setSyncing(id);
    try {
      await post(`/api/connectors/${id}/sync`, {});
      setToast("Sync finished");
      load();
    } finally {
      setSyncing("");
    }
  }

  async function saveNote(e) {
    e.preventDefault();
    setSavingNote(true);
    setError("");
    try {
      await post("/api/catalog", { title: noteTitle, body: noteBody, owner: noteOwner });
      setNoteTitle("");
      setNoteBody("");
      setNoteOwner("");
      setShowNoteForm(false);
      setFilter("manual");
      setPage(1);
      setToast("Note added to search");
      await load("manual", q, owner, 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingNote(false);
    }
  }

  async function removeNote(id) {
    try {
      await post(`/api/catalog/${id}/remove`, {});
      setOpen(null);
      setToast("Note removed from search");
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <PageHeader
        kicker="Connectors"
        title="Your team’s knowledge, in one place."
        lede="Connect a source or add a workspace note. New notes are searchable as soon as you save them."
        actions={<button type="button" className="btn" onClick={() => setShowNoteForm((v) => !v)}>{showNoteForm ? "Close" : "Add a note"}</button>}
      />
      {error && <Banner kind="error">{error}</Banner>}
      {showNoteForm && (
        <form className="panel answer-wrap" onSubmit={saveNote}>
          <h2>Add a searchable workspace note</h2>
          <label className="field-label">Title
            <input className="search-field" value={noteTitle} onChange={(e) => setNoteTitle(e.target.value)} required minLength={2} maxLength={120} placeholder="e.g. Release checklist" />
          </label>
          <label className="field-label">Content
            <textarea className="search-field" value={noteBody} onChange={(e) => setNoteBody(e.target.value)} required minLength={12} maxLength={20000} rows={7} placeholder="Paste the current process, decision, or reference here…" />
          </label>
          <label className="field-label">Owner
            <input className="search-field" value={noteOwner} onChange={(e) => setNoteOwner(e.target.value)} maxLength={120} placeholder="Optional; defaults to your name" />
          </label>
          <div className="row">
            <button type="submit" className="btn" disabled={savingNote}>{savingNote ? "Saving…" : "Save note"}</button>
            <span className="muted">Sensitive values are redacted before indexing.</span>
          </div>
        </form>
      )}
      {loading ? (
        <Skeleton rows={5} />
      ) : (
        <div className="grid-3">
          {list.map((c) => (
            <article key={c.id} className="panel">
              <div className={c.status === "connected" ? "status" : "status off"}>
                {c.status} · {c.mode}
              </div>
              <h3>{c.name}</h3>
              <p className="muted">{c.account}</p>
              <div className="meta-row">
                <span>Items</span>
                <strong>{c.items}</strong>
              </div>
              <div className="meta-row">
                <span>Last sync</span>
                <span>{c.lastSync ? c.lastSync.slice(0, 16).replace("T", " ") : "never"}</span>
              </div>
              {c.lastError && <p className="error">{c.lastError}</p>}
              <div className="row">
                <button type="button" className="btn ghost sm" onClick={() => setPending(c)}>
                  <Icon name="plug" size={14} />
                  {c.status === "connected" ? "Disconnect" : "Connect demo"}
                </button>
                {c.liveAvailable && c.status !== "connected" && (
                  <button type="button" className="btn ghost sm" onClick={() => startOauth(c.id)}>
                    Connect live
                  </button>
                )}
                <button type="button" className="btn ghost sm" onClick={() => sync(c.id)} disabled={syncing === c.id}>
                  <Icon name="refresh" size={14} />
                  {syncing === c.id ? "Syncing…" : "Sync"}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
      <section className="answer-wrap">
        <div className="kicker">Indexed catalog · {catalog.total}</div>
        <div className="filters">
          <input
            className="search-field"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && load(filter, q, owner, 1)}
            placeholder="Filter by title"
            aria-label="Filter catalog"
            style={{ maxWidth: 220 }}
          />
          <input
            className="search-field"
            value={owner}
            onChange={(e) => setOwner(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && load(filter, q, owner, 1)}
            placeholder="Owner"
            aria-label="Filter by owner"
            style={{ maxWidth: 160 }}
          />
          <button
            type="button"
            className={!filter ? "chip on" : "chip"}
            onClick={() => {
              setFilter("");
              setPage(1);
              load("", q, owner, 1);
            }}
          >
            All
          </button>
          {["drive", "notion", "slack", "manual"].map((s) => (
            <button
              key={s}
              type="button"
              className={filter === s ? "chip on" : "chip"}
              onClick={() => {
                setFilter(s);
                setPage(1);
                load(s, q, owner, 1, sort);
              }}
            >
              {s === "manual" ? "Notes" : s}
            </button>
          ))}
          <select
            aria-label="Sort catalog"
            value={sort}
            onChange={(e) => {
              const v = e.target.value;
              setSort(v);
              setPage(1);
              load(filter, q, owner, 1, v);
            }}
          >
            <option value="updatedOn">Updated</option>
            <option value="title">Title</option>
          </select>
        </div>
        {catalog.items.length === 0 ? (
          <Empty title="Nothing indexed" body="Connect a source, add a workspace note, or clear the title filter." icon="layers" />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Source</th>
                  <th>Owner</th>
                  <th>Updated</th>
                </tr>
              </thead>
              <tbody>
                {catalog.items.map((d) => (
                  <tr key={d.id}>
                    <td>
                      <button
                        type="button"
                        className="linkish"
                        onClick={async () => setOpen(await get(`/api/docs/${d.id}`))}
                      >
                        {d.title}
                      </button>
                    </td>
                    <td>{d.source}</td>
                    <td>{d.owner}</td>
                    <td>{d.updated}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {catalog.pages > 1 && (
          <div className="row" style={{ marginTop: 12 }}>
            <button
              type="button"
              className="btn ghost sm"
              disabled={page <= 1}
              onClick={() => {
                const n = page - 1;
                setPage(n);
                load(filter, q, owner, n);
              }}
            >
              Previous
            </button>
            <span className="muted">
              Page {catalog.page} of {catalog.pages}
            </span>
            <button
              type="button"
              className="btn ghost sm"
              disabled={page >= catalog.pages}
              onClick={() => {
                const n = page + 1;
                setPage(n);
                load(filter, q, owner, n);
              }}
            >
              Next
            </button>
          </div>
        )}
      </section>
      {open && (
        <Drawer
          title={open.title}
          onClose={() => setOpen(null)}
          footer={open.source === "manual" ? (
            <div className="row">
              <span className="muted">Workspace note · {open.owner}</span>
              {(role === "owner" || role === "admin") && <button type="button" className="btn danger" onClick={() => setPendingNote(open)}>Remove note</button>}
            </div>
          ) : (
            <a className="btn" href={open.url} target="_blank" rel="noreferrer">
              <Icon name="external" size={14} />
              Open original
            </a>
          )}
        >
          <pre className="body">{open.body}</pre>
        </Drawer>
      )}
      {pending && (
        <Confirm
          title={`${pending.status === "connected" ? "Disconnect" : "Connect"} ${pending.name}?`}
          body="This change is stored on the server and survives refresh."
          confirm={pending.status === "connected" ? "Disconnect" : "Connect"}
          onYes={() => toggle(pending.id)}
          onNo={() => setPending(null)}
        />
      )}
      {pendingNote && (
        <Confirm
          title={`Remove “${pendingNote.title}” from search?`}
          body="The note will stop appearing in results and the catalog."
          confirm="Remove note"
          onYes={() => { const id = pendingNote.id; setPendingNote(null); removeNote(id); }}
          onNo={() => setPendingNote(null)}
        />
      )}
      <Toast text={toast} />
    </>
  );
}
