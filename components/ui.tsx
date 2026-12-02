"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { ChevronsUpDown, CircleAlert, Search, X } from "lucide-react";
import { initials } from "@/lib/format";
import type { Status, Ticket } from "@/lib/tickets";
import type { Lead } from "@/lib/models";

export type Tone = "neutral" | "primary" | "success" | "warning" | "danger";

export const priorityTone: Record<Ticket["priority"], Tone> = {
  High: "danger",
  Medium: "warning",
  Low: "neutral",
};
export const statusTone: Record<Status | Lead["status"], Tone> = {
  Open: "neutral",
  "In Progress": "primary",
  Resolved: "success",
  New: "primary",
  Contacted: "warning",
  Closed: "neutral",
};

export function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <span className={`badge tone-${tone}`}>{children}</span>;
}

export function Avatar({ name }: { name: string }) {
  return (
    <span className="avatar" aria-hidden>
      {initials(name)}
    </span>
  );
}

export function PageHeader({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <div className="page-header">
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {children}
    </div>
  );
}

export function ErrorMessage({ children }: { children: string }) {
  if (!children) return null;
  return (
    <div className="error" role="alert">
      <CircleAlert size={16} aria-hidden />
      {children}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  children,
}: {
  icon: ReactNode;
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <div className="empty">
      <span className="empty-icon">{icon}</span>
      <strong>{title}</strong>
      {description && <p>{description}</p>}
      {children}
    </div>
  );
}

export function SearchInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="search">
      <Search size={16} aria-hidden />
      <input
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {value && (
        <button aria-label="Clear search" onClick={() => onChange("")}>
          <X size={14} />
        </button>
      )}
    </div>
  );
}

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

/** A status badge that opens the list of statuses. */
export function StatusSelect<T extends Status | Lead["status"]>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly T[];
  onChange: (value: T) => void;
}) {
  return (
    <span className={`status-select tone-${statusTone[value]}`}>
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
      >
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
      <ChevronsUpDown size={12} aria-hidden />
    </span>
  );
}

/** A panel that slides in from the side: the details of a record, or the menu on a phone. */
export function Sheet({
  open,
  onClose,
  title,
  description,
  side = "right",
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  side?: "left" | "right";
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    if (open && !dialog.current?.open) {
      dialog.current?.showModal();
      // The close button comes first, but a form starts in its first field.
      dialog.current?.querySelector<HTMLElement>("[name]")?.focus();
    }
    if (!open) dialog.current?.close();
  }, [open]);
  return (
    <dialog
      ref={dialog}
      className={`sheet sheet-${side}`}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClose={onClose}
      // A press on the backdrop closes it. A text selection that ends there does not.
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      {open && (
        <>
          <div className="sheet-header">
            <div>
              <h2 id={titleId}>{title}</h2>
              {description && <p>{description}</p>}
            </div>
            <button
              type="button"
              className="icon-button"
              aria-label="Close"
              onClick={onClose}
            >
              <X size={16} />
            </button>
          </div>
          {children}
        </>
      )}
    </dialog>
  );
}
