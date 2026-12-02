"use client";

import { useState, type FormEvent } from "react";
import { Plus, Users } from "lucide-react";
import { request } from "@/lib/client";
import { formatDate, shortId } from "@/lib/format";
import { leadStatuses, type Lead } from "@/lib/models";
import {
  Avatar,
  EmptyState,
  ErrorMessage,
  PageHeader,
  SearchInput,
  Segmented,
  Sheet,
  StatusSelect,
} from "./ui";

type Filter = "All" | Lead["status"];

export function LeadsPanel({
  leads,
  ready,
  onCreate,
  onOpen,
  onMove,
}: {
  leads: Lead[];
  ready: boolean;
  onCreate: () => void;
  onOpen: (lead: Lead) => void;
  onMove: (id: string, status: Lead["status"]) => void;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("All");
  const filtering = query !== "" || filter !== "All";
  const filtered = leads.filter(
    (lead) =>
      `${lead.name} ${lead.email} ${lead.phone} ${lead.interest}`
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      (filter === "All" || lead.status === filter),
  );
  const count = (option: Filter) =>
    option === "All"
      ? leads.length
      : leads.filter((lead) => lead.status === option).length;
  return (
    <>
      <PageHeader
        title="Leads"
        description="Enquiries from potential customers, ready for follow-up."
      >
        <button
          className="button primary"
          disabled={!ready}
          onClick={onCreate}
        >
          <Plus size={16} aria-hidden /> Add lead
        </button>
      </PageHeader>
      <div className="card">
        <div className="toolbar card-toolbar">
          <SearchInput label="Search leads" value={query} onChange={setQuery} />
          <Segmented<Filter>
            label="Lead status"
            value={filter}
            onChange={setFilter}
            options={(["All", ...leadStatuses] as Filter[]).map((option) => ({
              value: option,
              label: (
                <>
                  {option} <span>{count(option)}</span>
                </>
              ),
            }))}
          />
        </div>
        {filtered.length === 0 ? (
          <EmptyState
            icon={<Users size={20} />}
            title={
              !ready
                ? "Loading leads"
                : filtering
                  ? "No matching leads"
                  : "No leads yet"
            }
            description={
              !ready
                ? undefined
                : filtering
                  ? "Try another search or status."
                  : "Leads appear here when your agent or your team adds one."
            }
          >
            {ready &&
              (filtering ? (
                <button
                  className="button"
                  onClick={() => {
                    setQuery("");
                    setFilter("All");
                  }}
                >
                  Clear filters
                </button>
              ) : (
                <button className="button" onClick={onCreate}>
                  Add lead
                </button>
              ))}
          </EmptyState>
        ) : (
          <div className="table-scroll">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Interested in</th>
                  <th>Contact</th>
                  <th>Status</th>
                  <th className="end">Created</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((lead) => (
                  <tr key={lead.id}>
                    <td>
                      <button
                        className="row-link person"
                        onClick={() => onOpen(lead)}
                      >
                        <Avatar name={lead.name} />
                        <span className="stack">
                          <strong>{lead.name}</strong>
                          <span className="record-id">{shortId(lead.id)}</span>
                        </span>
                      </button>
                    </td>
                    <td className="wide muted">{lead.interest}</td>
                    <td className="muted">
                      <span className="stack">
                        {lead.email && <span>{lead.email}</span>}
                        {lead.phone && <span>{lead.phone}</span>}
                      </span>
                    </td>
                    <td>
                      <StatusSelect
                        label={`Status for ${lead.name}`}
                        value={lead.status}
                        options={leadStatuses}
                        onChange={(status) => onMove(lead.id, status)}
                      />
                    </td>
                    <td className="end muted">{formatDate(lead.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}

export function LeadSheet({
  open,
  lead,
  onClose,
  onSaved,
}: {
  open: boolean;
  /** The lead to edit. A new one is created without it. */
  lead?: Lead;
  onClose: () => void;
  onSaved: (lead: Lead) => void;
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
        await request<Lead>(lead ? `/api/leads/${lead.id}` : "/api/leads", {
          method: lead ? "PATCH" : "POST",
          body: JSON.stringify(data),
        }),
      );
      close();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unable to save lead");
    } finally {
      setSaving(false);
    }
  }
  return (
    <Sheet
      open={open}
      onClose={close}
      title={lead ? "Lead details" : "Add lead"}
      description={
        lead
          ? `${shortId(lead.id)}, created ${formatDate(lead.createdAt)}`
          : "Record an enquiry from a potential customer."
      }
    >
      <form className="sheet-form" onSubmit={submit} key={lead?.id ?? "new"}>
        <div className="fields">
          <label>
            Name
            <input
              name="name"
              required
              maxLength={80}
              defaultValue={lead?.name}
            />
          </label>
          <div className="field-pair">
            <label>
              Email
              <input
                type="email"
                name="email"
                maxLength={254}
                defaultValue={lead?.email}
              />
            </label>
            <label>
              Phone
              <input name="phone" maxLength={40} defaultValue={lead?.phone} />
            </label>
          </div>
          <p className="hint">Add an email address or a phone number.</p>
          <label>
            Interested in
            <input
              name="interest"
              required
              maxLength={160}
              placeholder="An e-commerce website"
              defaultValue={lead?.interest}
            />
          </label>
          <label>
            Enquiry summary
            <textarea
              name="summary"
              required
              rows={5}
              maxLength={5000}
              placeholder="What they need, and any agreed next steps"
              defaultValue={lead?.summary}
            />
          </label>
          <label>
            Status
            <select name="status" defaultValue={lead?.status ?? "New"}>
              {leadStatuses.map((status) => (
                <option key={status}>{status}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="sheet-footer">
          <ErrorMessage>{error}</ErrorMessage>
          <button type="button" className="button" onClick={close}>
            Cancel
          </button>
          <button type="submit" className="button primary" disabled={saving}>
            {saving ? "Saving…" : lead ? "Save changes" : "Add lead"}
          </button>
        </div>
      </form>
    </Sheet>
  );
}
