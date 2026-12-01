"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Plus, Search, Users, X } from "lucide-react";
import { leadStatuses, type Lead } from "@/lib/models";
import { request } from "@/lib/client";

export function LeadsPanel() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All statuses");
  const [selected, setSelected] = useState<Lead | null>(null);
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const records = await request<Lead[]>("/api/leads");
        if (active) {
          setLeads(records);
          setReady(true);
        }
      } catch (error) {
        if (active)
          setError(
            error instanceof Error ? error.message : "Unable to load leads",
          );
      }
    }
    void load();
    const timer = setInterval(() => {
      if (!document.hidden) void load();
    }, 5000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);
  useEffect(() => {
    if (creating || selected) dialog.current?.showModal();
    else dialog.current?.close();
  }, [creating, selected]);
  function close() {
    setCreating(false);
    setSelected(null);
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const input = Object.fromEntries(new FormData(event.currentTarget));
    setSaving(true);
    try {
      const saved = await request<Lead>(
        selected ? `/api/leads/${selected.id}` : "/api/leads",
        {
          method: selected ? "PATCH" : "POST",
          body: JSON.stringify(input),
        },
      );
      setLeads((current) =>
        selected
          ? current.map((lead) => (lead.id === saved.id ? saved : lead))
          : [saved, ...current],
      );
      setError("");
      close();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unable to save lead");
    } finally {
      setSaving(false);
    }
  }
  async function changeStatus(lead: Lead, status: string) {
    try {
      const updated = await request<Lead>(`/api/leads/${lead.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      setLeads((current) =>
        current.map((item) => (item.id === lead.id ? updated : item)),
      );
      setError("");
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Unable to update lead",
      );
    }
  }
  const filtered = leads.filter(
    (lead) =>
      `${lead.name} ${lead.email} ${lead.phone} ${lead.interest}`
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      (filter === "All statuses" || lead.status === filter),
  );
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Leads</h1>
          <p>Keep track of enquiries and follow up with potential customers.</p>
        </div>
        <button
          className="primary-button"
          disabled={!ready}
          onClick={() => {
            setError("");
            setCreating(true);
          }}
        >
          <Plus size={17} />
          Add lead
        </button>
      </div>
      {error && (
        <div className="error" role="alert">
          {error}
        </div>
      )}
      <div className="summary-strip">
        <strong>{leads.length} total leads</strong>
        {leadStatuses.map((status) => (
          <span key={status}>
            {leads.filter((lead) => lead.status === status).length}{" "}
            {status.toLowerCase()}
          </span>
        ))}
      </div>
      <div className="toolbar">
        <label className="search">
          <Search size={17} />
          <input
            aria-label="Search leads"
            placeholder="Search names, services, or contacts…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <label className="filter">
          <select
            aria-label="Filter lead status"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          >
            <option>All statuses</option>
            {leadStatuses.map((status) => (
              <option key={status}>{status}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Interested in</th>
              <th>Contact</th>
              <th>Status</th>
              <th>Created</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((lead) => (
              <tr key={lead.id}>
                <td>
                  <button
                    className="ticket-link"
                    onClick={() => {
                      setError("");
                      setSelected(lead);
                    }}
                  >
                    <strong>{lead.name}</strong>
                    <span className="ticket-id">{lead.id.slice(0, 11)}</span>
                  </button>
                </td>
                <td className="lead-interest">{lead.interest}</td>
                <td>
                  <div className="contact-lines">
                    <span>{lead.email}</span>
                    <span>{lead.phone}</span>
                  </div>
                </td>
                <td>
                  <select
                    aria-label={`Status for ${lead.name}`}
                    value={lead.status}
                    onChange={(event) =>
                      void changeStatus(lead, event.target.value)
                    }
                  >
                    {leadStatuses.map((status) => (
                      <option key={status}>{status}</option>
                    ))}
                  </select>
                </td>
                <td>
                  {new Date(lead.createdAt).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <div className="empty">
            <Users size={25} />
            <p>
              {!ready
                ? "Loading leads…"
                : query || filter !== "All statuses"
                  ? "No matching leads"
                  : "Your first enquiry starts here."}
            </p>
            {ready && !query && filter === "All statuses" && (
              <button
                className="secondary-button"
                onClick={() => setCreating(true)}
              >
                Add a lead
              </button>
            )}
          </div>
        )}
      </div>
      <dialog
        ref={dialog}
        aria-labelledby="lead-dialog-title"
        onCancel={close}
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
      >
        {(creating || selected) && (
          <form onSubmit={submit} key={selected?.id ?? "new"}>
            <div className="dialog-header">
              <h2 id="lead-dialog-title">
                {selected ? "Lead details" : "Add a lead"}
              </h2>
              <button
                type="button"
                className="icon-button"
                aria-label="Close lead"
                onClick={close}
              >
                <X size={20} />
              </button>
            </div>
            <div className="form-body">
              <label>
                Name
                <input
                  name="name"
                  autoFocus
                  required
                  maxLength={80}
                  defaultValue={selected?.name}
                />
              </label>
              <div className="form-grid">
                <label>
                  Email
                  <input
                    type="email"
                    name="email"
                    maxLength={254}
                    defaultValue={selected?.email}
                  />
                </label>
                <label>
                  Phone
                  <input
                    name="phone"
                    maxLength={40}
                    defaultValue={selected?.phone}
                  />
                </label>
              </div>
              <p className="field-hint">
                Provide an email address or phone number for follow-up.
              </p>
              <label>
                Interested in
                <input
                  name="interest"
                  required
                  maxLength={160}
                  placeholder="e.g. An e-commerce website"
                  defaultValue={selected?.interest}
                />
              </label>
              <label>
                Enquiry summary
                <textarea
                  name="summary"
                  required
                  rows={4}
                  maxLength={5000}
                  placeholder="What do they need? Include any agreed next steps."
                  defaultValue={selected?.summary}
                />
              </label>
              <label>
                Status
                <select
                  name="status"
                  aria-label="Lead status"
                  defaultValue={selected?.status ?? "New"}
                >
                  {leadStatuses.map((status) => (
                    <option key={status}>{status}</option>
                  ))}
                </select>
              </label>
              {error && (
                <div role="alert" className="error">
                  {error}
                </div>
              )}
            </div>
            <div className="dialog-footer">
              <button
                type="button"
                className="secondary-button"
                onClick={close}
              >
                Cancel
              </button>
              <button disabled={saving} className="primary-button">
                {saving ? "Saving…" : selected ? "Save lead" : "Create lead"}
              </button>
            </div>
          </form>
        )}
      </dialog>
    </>
  );
}
