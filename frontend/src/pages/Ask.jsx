import { useEffect, useRef, useState } from "react";
import { get, post } from "../api.js";
import { Banner, Drawer, Empty, Icon, Skeleton, SrcBadge, Toast } from "../ui.jsx";

const SOURCE_OPTS = [
  { id: "drive", label: "Drive" },
  { id: "notion", label: "Notion" },
  { id: "slack", label: "Slack" },
  { id: "manual", label: "Workspace notes" },
];

export default function Ask() {
  const [query, setQuery] = useState("");
  const [recent, setRecent] = useState([]);
  const [sources, setSources] = useState(["drive", "notion", "slack", "manual"]);
  const [owner, setOwner] = useState("");
  const [type, setType] = useState("");
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(null);
  const [copied, setCopied] = useState("");
  const [team, setTeam] = useState(null);
  const seq = useRef(0);
  const inputRef = useRef(null);
  const abortRef = useRef(null);
  const [updatedAfter, setUpdatedAfter] = useState("");
  const [updatedBefore, setUpdatedBefore] = useState("");

  useEffect(() => {
    get("/api/recent").then(setRecent).catch(() => setRecent([]));
    get("/api/team").then(setTeam).catch(() => {});
    inputRef.current?.focus();
    function onKey(e) {
      if (e.key === "/" && e.target === document.body) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  async function ask(q) {
    const text = (q ?? query).trim();
    if (!text) return;
    setQuery(text);
    setBusy(true);
    setError("");
    setOpen(null);
    const n = ++seq.current;
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;
    try {
      const data = await post(
        "/api/ask",
        {
          query: text,
          sources,
          owner,
          type,
          previous: result?.query || "",
          updatedAfter,
          updatedBefore,
        },
        { signal: ac.signal }
      );
      if (n === seq.current) setResult(data);
    } catch (err) {
      if (err.name === "AbortError") return;
      if (n === seq.current) {
        setError(err.message);
        setResult(null);
      }
    } finally {
      if (n === seq.current) setBusy(false);
    }
  }

  async function openDoc(id) {
    try {
      setOpen(await get(`/api/docs/${id}`));
    } catch (err) {
      setError(err.message);
    }
  }

  function toggle(id) {
    setSources((cur) => (cur.includes(id) ? cur.filter((s) => s !== id) : [...cur, id]));
  }

  async function copy(text, label) {
    await navigator.clipboard.writeText(text);
    setCopied(label);
    setTimeout(() => setCopied(""), 1400);
  }

  async function rate(helpful) {
    if (!result) return;
    await post("/api/feedback", { query: result.query, helpful }).catch(() => {});
    setCopied(helpful ? "Marked helpful" : "Noted");
  }

  const noHits = result && result.results.length === 0 && result.mode !== "refused";

  return (
    <>
      <section className="hero">
        <div>
          <p className="kicker">Internal knowledge · 5–30 people</p>
          <h1>Where&apos;s the doc for that?</h1>
          <p className="lede">
            Ask in plain language. Ori cites Drive, Notion, and Slack — owner, date, and a
            link. Not a chatbot. Not enterprise search.
          </p>
          <form
            className="ask-box"
            onSubmit={(e) => {
              e.preventDefault();
              ask();
            }}
          >
            <span className="ask-ico" aria-hidden>
              <Icon name="search" size={18} />
            </span>
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Try “onboarding doc” or “who owns billing”"
              aria-label="Ask Ori"
            />
            <button type="submit" disabled={busy}>
              {busy ? "Looking…" : "Ask"}
            </button>
          </form>
          <div className="filters">
            {SOURCE_OPTS.map((s) => (
              <button
                key={s.id}
                type="button"
                className={sources.includes(s.id) ? "chip on" : "chip"}
                onClick={() => toggle(s.id)}
                aria-pressed={sources.includes(s.id)}
              >
                {s.label}
              </button>
            ))}
            <button
              type="button"
              className="chip"
              onClick={() => {
                setSources(["drive", "notion", "slack", "manual"]);
                setOwner("");
                setType("");
                setUpdatedAfter("");
                setUpdatedBefore("");
              }}
            >
              Reset filters
            </button>
            <input
              className="search-field"
              value={owner}
              onChange={(e) => setOwner(e.target.value)}
              placeholder="Owner"
              aria-label="Filter by owner"
              style={{ maxWidth: 140 }}
            />
              <select aria-label="Document type" value={type} onChange={(e) => setType(e.target.value)}>
              <option value="">Any type</option>
              <option value="doc">Docs</option>
              <option value="page">Pages</option>
              <option value="message">Slack</option>
              <option value="sheet">Sheets</option>
            </select>
            <input
              className="search-field"
              type="date"
              value={updatedAfter}
              onChange={(e) => setUpdatedAfter(e.target.value)}
              aria-label="Updated after"
              style={{ maxWidth: 160 }}
            />
            <input
              className="search-field"
              type="date"
              value={updatedBefore}
              onChange={(e) => setUpdatedBefore(e.target.value)}
              aria-label="Updated before"
              style={{ maxWidth: 160 }}
            />
          </div>
          {!result && recent.length > 0 && (
            <div className="chips">
              {recent.map((q) => (
                <button key={q} type="button" className="chip" onClick={() => ask(q)}>
                  <Icon name="clock" size={13} />
                  {q}
                </button>
              ))}
            </div>
          )}
        </div>
        <aside className="side-card">
          <p className="kicker">Workspace</p>
          <h2>{team?.name || "Your team"}</h2>
          <p>Extractive answers only. Secrets stay out of the index.</p>
          <div className="meta-row">
            <span>People</span>
            <strong>{team?.size ?? "—"}</strong>
          </div>
          <div className="meta-row">
            <span>Seat cap</span>
            <strong>30</strong>
          </div>
          <div className="meta-row">
            <span>Connectors</span>
            <strong>{team?.workspace ? "Northwind" : "Demo"}</strong>
          </div>
        </aside>
      </section>

      {error && <Banner kind="error">{error}</Banner>}
      {busy && (
        <div className="answer-wrap">
          <Skeleton rows={4} />
        </div>
      )}

      {result && !busy && (
        <section className="answer-wrap">
          {result.answer && (
            <div className="answer">
              <div className="kicker">
                <span className={`conf ${result.answer.confidence}`} />
                {result.answer.confidence} confidence · {result.mode} · {result.tookMs} ms
              </div>
              <p>{result.answer.text}</p>
              <div className="row" style={{ marginTop: 14 }}>
                <button type="button" className="btn ghost sm" onClick={() => copy(result.answer.text, "Copied")}>
                  <Icon name="copy" size={14} />
                  Copy
                </button>
                {result.answer.primaryId && result.results[0]?.url && (
                  <button
                    type="button"
                    className="btn ghost sm"
                    onClick={() => copy(result.results[0].url, "Link copied")}
                  >
                    <Icon name="external" size={14} />
                    Copy link
                  </button>
                )}
                <button type="button" className="btn ghost sm" onClick={() => rate(true)}>
                  <Icon name="thumbUp" size={14} />
                  Helpful
                </button>
                <button type="button" className="btn ghost sm" onClick={() => rate(false)}>
                  <Icon name="thumbDown" size={14} />
                  Not helpful
                </button>
                <button
                  type="button"
                  className="btn ghost sm"
                  onClick={async () => {
                    await post("/api/saved", { text: result.query }).catch(() => {});
                    setCopied("Saved");
                    get("/api/recent").then(setRecent).catch(() => {});
                  }}
                >
                  <Icon name="clock" size={14} />
                  Save
                </button>
                <button
                  type="button"
                  className="btn ghost sm"
                  onClick={() => {
                    setResult(null);
                    setQuery("");
                    inputRef.current?.focus();
                  }}
                >
                  <Icon name="search" size={14} />
                  New search
                </button>
              </div>
            </div>
          )}
          {noHits && (
            <Empty
              title="No strong matches"
              body="Try a document name, an owner, or a decision — “PTO”, “staging URL”, “brand kit”."
              icon="search"
            />
          )}
          {result.followups?.length > 0 && (
            <div className="chips" style={{ marginTop: 0 }}>
              {result.followups.map((q) => (
                <button key={q} type="button" className="chip" onClick={() => ask(q)}>
                  {q}
                </button>
              ))}
            </div>
          )}
          <div className="results">
            {result.results.map((d) => (
              <button key={d.id} type="button" className="card as-btn" onClick={() => openDoc(d.id)}>
                <SrcBadge source={d.source} />
                <div>
                  <h3>{d.title}</h3>
                  <div className="path">
                    {d.path} · {d.type}
                  </div>
                  <p className="snip">{d.excerpt || d.snippet}</p>
                </div>
                <div className="own">
                  {d.owner}
                  <br />
                  {d.updated}
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {open && (
        <Drawer
          title={open.title}
          kicker={`${open.source} · ${open.type}`}
          onClose={() => setOpen(null)}
          footer={
            <a className="btn" href={open.url} target="_blank" rel="noreferrer">
              <Icon name="external" size={14} />
              Open original
            </a>
          }
        >
          <p className="muted">
            {open.path} · {open.owner} · {open.updated}
          </p>
          <pre className="body">{open.body}</pre>
          {open.related?.length > 0 && (
            <div className="answer-wrap">
              <div className="kicker">Related</div>
              {open.related.map((r) => (
                <button key={r.id} type="button" className="linkish" onClick={() => openDoc(r.id)}>
                  {r.title}
                </button>
              ))}
            </div>
          )}
        </Drawer>
      )}
      <Toast text={copied} />
    </>
  );
}
