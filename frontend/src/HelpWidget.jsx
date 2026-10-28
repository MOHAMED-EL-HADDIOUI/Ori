import { useEffect, useRef, useState } from "react";
import { post } from "./api.js";
import { Icon } from "./ui.jsx";

const STARTERS = ["How do I sign in?", "Connectors", "How does Ask work?", "How do invites work?"];

export default function HelpWidget() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [messages, setMessages] = useState([]);
  const [suggestions, setSuggestions] = useState(STARTERS);
  const previous = useRef("");
  const messageSequence = useRef(0);
  const endRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, open, busy]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  function append(message) {
    messageSequence.current += 1;
    setMessages((current) => [...current, { ...message, id: messageSequence.current }]);
  }

  async function send(value = query) {
    const text = String(value || "").trim().slice(0, 280);
    if (!text || busy) return;
    setQuery("");
    setError("");
    append({ role: "user", text });
    setBusy(true);
    const priorQuestion = previous.current;
    previous.current = text;
    try {
      const result = await post("/api/help/ask", { query: text, previous: priorQuestion });
      append({ role: "assistant", text: result.answer, citations: result.citations || [], mode: result.mode });
      setSuggestions(result.suggestions || STARTERS);
    } catch (err) {
      setError(err.status === 429 ? "Too many help questions. Try again in a minute." : err.message || "Help is unavailable right now. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className="ori-help-launcher"
        onClick={() => setOpen((value) => !value)}
        aria-label="Ori Help"
        aria-expanded={open}
        aria-controls="ori-help-panel"
      >
        <Icon name={open ? "close" : "spark"} size={20} />
      </button>
      {open && (
        <section id="ori-help-panel" className="ori-help-panel" role="dialog" aria-labelledby="ori-help-title">
          <header className="ori-help-header">
            <div className="ori-help-mark"><Icon name="spark" size={17} /></div>
            <div>
              <h2 id="ori-help-title">Ori Help</h2>
              <p>Quick answers about using Ori</p>
            </div>
            <button type="button" className="icon-btn" aria-label="Close Ori Help" onClick={() => setOpen(false)}>
              <Icon name="close" size={16} />
            </button>
          </header>
          <div className="ori-help-transcript" aria-live="polite" aria-relevant="additions text">
            {messages.length === 0 && (
              <div className="ori-help-welcome">
                <strong>What can I help with?</strong>
                <p>Ask about sign-in, invites, sources, search, or workspace settings.</p>
              </div>
            )}
            {messages.map((message) => (
              <article className={`ori-help-message ${message.role}`} key={message.id}>
                <p>{message.text}</p>
                {message.citations?.length > 0 && (
                  <div className="ori-help-citations" aria-label="Help article citations">
                    <span>From</span>
                    {message.citations.map((citation) => <span className="ori-help-citation" key={citation.id}>{citation.title}</span>)}
                  </div>
                )}
                {message.mode === "extractive" && <span className="ori-help-mode">Help article</span>}
              </article>
            ))}
            {busy && <div className="ori-help-typing" role="status">Checking Ori’s help articles…</div>}
            {error && <p className="ori-help-error" role="alert">{error}</p>}
            {suggestions.length > 0 && (
              <div className="ori-help-suggestions" aria-label="Suggested questions">
                {suggestions.map((suggestion) => (
                  <button type="button" key={suggestion} disabled={busy} onClick={() => send(suggestion)}>{suggestion}</button>
                ))}
              </div>
            )}
            <div ref={endRef} />
          </div>
          <form className="ori-help-form" onSubmit={(event) => { event.preventDefault(); send(); }}>
            <textarea
              ref={inputRef}
              value={query}
              onChange={(event) => setQuery(event.target.value.slice(0, 280))}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  send();
                }
              }}
              rows={1}
              maxLength={280}
              placeholder="Ask a question about Ori…"
              aria-label="Ask Ori Help"
              disabled={busy}
            />
            <button type="submit" aria-label="Send help question" disabled={busy || !query.trim()}>
              <Icon name="send" size={16} />
            </button>
          </form>
        </section>
      )}
    </>
  );
}
