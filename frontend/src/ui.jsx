import { useEffect } from "react";
import { Icon, Spinner } from "./icons.jsx";

export function PageHeader({ kicker, title, lede, actions }) {
  return (
    <header className="ph">
      <div>
        {kicker && <p className="kicker">{kicker}</p>}
        <h1 className="page-title">{title}</h1>
        {lede && <p className="lede">{lede}</p>}
      </div>
      {actions && <div className="ph-actions">{actions}</div>}
    </header>
  );
}

export function Empty({ title, body, action, icon = "search" }) {
  return (
    <div className="empty">
      <div className="empty-mark" aria-hidden>
        <Icon name={icon} size={22} />
      </div>
      <h3>{title}</h3>
      {body && <p className="muted">{body}</p>}
      {action}
    </div>
  );
}

export function Skeleton({ rows = 3 }) {
  return (
    <div className="skel-wrap" aria-hidden>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="skel" style={{ width: `${92 - i * 11}%` }} />
      ))}
    </div>
  );
}

export function Banner({ kind = "info", children }) {
  const icon = kind === "error" ? "alert" : kind === "ok" ? "check" : "info";
  return (
    <div className={`banner ${kind}`} role={kind === "error" ? "alert" : "status"}>
      <Icon name={icon} size={16} />
      <div>{children}</div>
    </div>
  );
}

export function Toast({ text }) {
  if (!text) return null;
  return (
    <div className="toast" role="status" aria-live="polite">
      <Icon name="check" size={14} />
      {text}
    </div>
  );
}

export function SrcBadge({ source }) {
  const label = source === "drive" ? "Dr" : source === "notion" ? "No" : source === "manual" ? "Note" : "Sl";
  return (
    <span className={`src ${source}`} title={source}>
      {label}
    </span>
  );
}

export function Confirm({ title, body, confirm, onYes, onNo }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onNo();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onNo]);

  return (
    <div className="drawer-bg center" onClick={onNo} role="presentation">
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="confirm-title">
        <h3 id="confirm-title">{title}</h3>
        <p className="muted">{body}</p>
        <div className="row">
          <button type="button" className="btn danger" onClick={onYes}>
            {confirm}
          </button>
          <button type="button" className="btn ghost" onClick={onNo}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

export function Drawer({ title, kicker, onClose, children, footer }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="drawer-bg" onClick={onClose} role="presentation">
      <aside className="drawer" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={title || "Details"}>
        <div className="drawer-top">
          <div>
            {kicker && <div className="kicker">{kicker}</div>}
            {title && <h2>{title}</h2>}
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <Icon name="close" size={16} />
          </button>
        </div>
        {children}
        {footer}
      </aside>
    </div>
  );
}

export function Btn({ children, busy, icon, variant = "solid", size, className = "", ...rest }) {
  const cls = ["btn", variant !== "solid" ? variant : "", size || "", className].filter(Boolean).join(" ");
  return (
    <button type="button" className={cls} disabled={busy || rest.disabled} {...rest}>
      {busy ? <Spinner size={14} /> : icon ? <Icon name={icon} size={15} /> : null}
      <span>{busy && rest.busyLabel ? rest.busyLabel : children}</span>
    </button>
  );
}

export { Icon, Spinner };
