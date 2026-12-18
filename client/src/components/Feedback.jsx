import { AlertCircle, CheckCircle2, LoaderCircle } from "lucide-react";

export function Loading({ label = "Loading" }) {
  return <div className="loading-state"><LoaderCircle className="spin" size={20} /> <span>{label}…</span></div>;
}

export function Notice({ children, kind = "error" }) {
  if (!children) return null;
  const Icon = kind === "success" ? CheckCircle2 : AlertCircle;
  return <div className={`notice notice-${kind}`} role={kind === "error" ? "alert" : "status"}><Icon size={17} /> <span>{children}</span></div>;
}

export function EmptyState({ icon: Icon, title, children, action }) {
  return <div className="empty-state">{Icon && <span className="empty-icon"><Icon size={22} /></span>}<h3>{title}</h3>{children && <p>{children}</p>}{action}</div>;
}

export function Modal({ title, subtitle, onClose, children, wide = false }) {
  return <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <section className={`modal-card ${wide ? "modal-wide" : ""}`} role="dialog" aria-modal="true" aria-label={title}>
      <header className="modal-heading"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div><button className="icon-button" type="button" onClick={onClose} aria-label="Close dialog">×</button></header>
      {children}
    </section>
  </div>;
}

export function ConfirmModal({ title, message, confirmLabel = "Delete", busy = false, onConfirm, onClose }) {
  return <Modal title={title} subtitle={message} onClose={onClose}>
    <div className="form-actions">
      <button type="button" className="button button-secondary" onClick={onClose} disabled={busy}>Cancel</button>
      <button type="button" className="button button-quiet-danger" onClick={onConfirm} disabled={busy}>{busy ? "Working…" : confirmLabel}</button>
    </div>
  </Modal>;
}
