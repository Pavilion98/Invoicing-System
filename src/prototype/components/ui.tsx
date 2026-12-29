"use client";

import type { ReactNode } from "react";

export function Banner({
  tone,
  children,
}: {
  tone: "error" | "warn" | "ok" | "info";
  children: ReactNode;
}) {
  return <div className={`prototype-banner ${tone}`}>{children}</div>;
}

export function Skeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div aria-busy="true" aria-live="polite">
      {Array.from({ length: rows }, (_, i) => (
        <div className="prototype-skeleton" key={i} />
      ))}
    </div>
  );
}

export function EmptyState({
  title,
  action,
}: {
  title: string;
  action?: ReactNode;
}) {
  return (
    <div className="prototype-card">
      <p>{title}</p>
      {action}
    </div>
  );
}

export function ErrorState({
  title,
  onRetry,
}: {
  title: string;
  onRetry?: () => void;
}) {
  return (
    <Banner tone="error">
      <p>{title}</p>
      {onRetry ? (
        <button className="prototype-btn" type="button" onClick={onRetry}>
          Retry
        </button>
      ) : null}
    </Banner>
  );
}

export function ConfirmDialog({
  title,
  body,
  confirmLabel,
  onConfirm,
  onCancel,
}: {
  title: string;
  body: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="prototype-dialog" role="dialog" aria-modal="true">
      <h3>{title}</h3>
      <p>{body}</p>
      <div className="prototype-actions">
        <button className="prototype-btn" type="button" onClick={onConfirm}>
          {confirmLabel}
        </button>
        <button className="prototype-btn secondary" type="button" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
}

export function PaginationBar({
  page,
  pageSize,
  total,
}: {
  page: number;
  pageSize: number;
  total: number;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <p>
      Page {page} of {pages} · {total} records
    </p>
  );
}

export function CodeSwitcher({
  codes,
  value,
  onChange,
}: {
  codes: string[];
  value: string;
  onChange: (code: string) => void;
}) {
  return (
    <div className="prototype-actions">
      {codes.map((code) => (
        <button
          key={code}
          className={`prototype-btn ${value === code ? "" : "secondary"}`}
          type="button"
          onClick={() => onChange(code)}
        >
          {code}
        </button>
      ))}
    </div>
  );
}
