import { useState } from "react";
import { post } from "../api.js";
import { Banner, Empty, Icon, PageHeader, Skeleton, Toast } from "../ui.jsx";

const STARTERS = ["where's the onboarding doc", "staging url", "current brand kit", "who owns billing"];

export default function Slack() {
  const [text, setText] = useState("");
  const [thread, setThread] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");

  async function send(q) {
    const query = (q ?? text).trim();
    if (!query || busy) return;
    setText("");
    setBusy(true);
    setError("");
    setThread((t) => [...t, { kind: "user", text: `/ori ${query}` }]);
    try {
        const prevUser = thread.filter((m) => m.kind === "user").at(-1);
        const prev = prevUser?.text?.replace(/^\/ori\s+/, "") || "";
        const data = await post("/api/slack/ori", { text: query, previous: prev });
        setThread((t) => [...t, { kind: "ori", data }]);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        kicker="Slash command"
        title="/ori in Slack"
        lede="Same retrieval engine as Ask. This screen is a labeled demo — not a live Slack socket — until OAuth is configured."
      />
      <div className="slack-app">
        <div className="slack-side">
          <div className="slack-ws">northwind-labs</div>
          <div className="slack-ch on"># eng</div>
          <div className="slack-ch"># product</div>
          <div className="slack-ch"># ship</div>
          <div className="slack-ch"># it</div>
        </div>
        <div className="slack-main">
          <div className="slack-head">
            <span>#eng</span>
            <span className="demo-pill">demo</span>
          </div>
          <div className="slack-thread">
            {thread.length === 0 && !busy && (
              <Empty title="Quiet channel" body="Type /ori and a question, or use a starter below." icon="hash" />
            )}
            {thread.map((m, i) =>
              m.kind === "user" ? (
                <div key={i} className="slack-msg">
                  <strong>you</strong>
                  <span>{m.text}</span>
                </div>
              ) : (
                <div key={i} className="slack-msg ori">
                  <strong>Ori</strong>
                  <span>{m.data.answer?.text}</span>
                  <div className="slack-cites">
                    {(m.data.citations || []).map((c) => (
                      <a key={c.id} href={c.url} target="_blank" rel="noreferrer">
                        <em>{c.source}</em> {c.title}
                      </a>
                    ))}
                  </div>
                  {m.data.citations?.[0]?.url && (
                    <button
                      type="button"
                      className="btn ghost sm"
                      onClick={async () => {
                        await navigator.clipboard.writeText(m.data.citations[0].url);
                        setCopied("Link copied");
                        setTimeout(() => setCopied(""), 1400);
                      }}
                    >
                      <Icon name="copy" size={13} />
                      Copy link
                    </button>
                  )}
                  {(m.data.followups || []).length > 0 && (
                    <div className="chips" style={{ marginTop: 8 }}>
                      {m.data.followups.slice(0, 3).map((q) => (
                        <button key={q} type="button" className="chip" onClick={() => send(q)}>
                          {q}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )
            )}
            {busy && <Skeleton rows={3} />}
          </div>
          <form
            className="slack-input"
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
          >
            <span>/ori</span>
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="where's the doc for X"
              aria-label="Slack slash command"
            />
            <button className="btn sm" type="submit" disabled={busy} aria-label="Send">
              <Icon name="send" size={14} />
              Send
            </button>
          </form>
        </div>
      </div>
      {error && <Banner kind="error">{error}</Banner>}
      <Toast text={copied} />
      <div className="chips">
        {STARTERS.map((q) => (
          <button key={q} type="button" className="chip" onClick={() => send(q)}>
            /ori {q}
          </button>
        ))}
      </div>
    </>
  );
}
