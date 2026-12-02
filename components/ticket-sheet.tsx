"use client";

import { useState, type FormEvent } from "react";
import { request } from "@/lib/client";
import { formatDate, shortId } from "@/lib/format";
import { statuses, type Status, type Ticket } from "@/lib/tickets";
import { ErrorMessage, Sheet } from "./ui";

export function TicketSheet({
  open,
  ticket,
  status = "Open",
  onClose,
  onSaved,
}: {
  open: boolean;
  /** The ticket to edit. A new one is created without it. */
  ticket?: Ticket;
  /** The status a new ticket starts with. */
  status?: Status;
  onClose: () => void;
  onSaved: (ticket: Ticket) => void;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  function close() {
    setError("");
    onClose();
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const data = Object.fromEntries(new FormData(event.currentTarget));
    setSaving(true);
    try {
      onSaved(
        await request<Ticket>(
          ticket ? `/api/tickets/${ticket.id}` : "/api/tickets",
          { method: ticket ? "PATCH" : "POST", body: JSON.stringify(data) },
        ),
      );
      close();
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Unable to save ticket",
      );
    } finally {
      setSaving(false);
    }
  }
  return (
    <Sheet
      open={open}
      onClose={close}
      title={ticket ? "Ticket details" : "Create ticket"}
      description={
        ticket
          ? `${shortId(ticket.id)}, created ${formatDate(ticket.createdAt)}`
          : "Record a support request."
      }
    >
      <form
        className="sheet-form"
        onSubmit={submit}
        key={ticket?.id ?? `new-${status}`}
      >
        <div className="fields">
          <label>
            Subject
            <input
              name="title"
              required
              maxLength={160}
              placeholder="What do they need help with?"
              defaultValue={ticket?.title}
            />
          </label>
          <label>
            Description
            <textarea
              name="description"
              required
              maxLength={5000}
              rows={5}
              placeholder="What happened, and what has been tried"
              defaultValue={ticket?.description}
            />
          </label>
          <div className="field-pair">
            <label>
              Status
              <select name="status" defaultValue={ticket?.status ?? status}>
                {statuses.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
            <label>
              Priority
              <select
                name="priority"
                defaultValue={ticket?.priority ?? "Medium"}
              >
                <option>Low</option>
                <option>Medium</option>
                <option>High</option>
              </select>
            </label>
          </div>
          <fieldset>
            <legend>Customer</legend>
            <label>
              Name
              <input
                name="customer"
                required
                maxLength={80}
                defaultValue={ticket?.customer}
              />
            </label>
            <div className="field-pair">
              <label>
                Email
                <input
                  type="email"
                  name="email"
                  maxLength={254}
                  defaultValue={ticket?.email}
                />
              </label>
              <label>
                Phone
                <input
                  name="phone"
                  maxLength={40}
                  defaultValue={ticket?.phone}
                />
              </label>
            </div>
            <p className="hint">Add an email address or a phone number.</p>
          </fieldset>
        </div>
        <div className="sheet-footer">
          <ErrorMessage>{error}</ErrorMessage>
          <button type="button" className="button" onClick={close}>
            Cancel
          </button>
          <button type="submit" className="button primary" disabled={saving}>
            {saving ? "Saving…" : ticket ? "Save changes" : "Create ticket"}
          </button>
        </div>
      </form>
    </Sheet>
  );
}
