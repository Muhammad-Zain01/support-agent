"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Headphones,
  LayoutDashboard,
  Ticket as TicketIcon,
  Plus,
  Search,
  Columns3,
  List,
  X,
  Circle,
  CircleCheck,
  Clock3,
  ChevronRight,
  Inbox,
  Mail,
  SlidersHorizontal,
  ArrowUpRight,
  Users,
  Building2,
} from "lucide-react";
import {
  isTicket,
  statuses,
  storageKey,
  type Status,
  type Ticket,
} from "@/lib/tickets";

import { request } from "@/lib/client";
import { LeadsPanel } from "@/components/leads-panel";
import { BusinessPanel } from "@/components/business-panel";
const statusIcons = {
  Open: Circle,
  "In Progress": Clock3,
  Resolved: CircleCheck,
};
const initials = (name: string) =>
  name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
const formatDate = (date: string) =>
  new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });

export default function Dashboard() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [saving, setSaving] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [section, setSection] = useState<
    "tickets" | "overview" | "leads" | "business"
  >("tickets");
  const [view, setView] = useState<"board" | "list">("board");
  const [query, setQuery] = useState("");
  const [priority, setPriority] = useState("All priorities");
  const [selected, setSelected] = useState<Ticket | null>(null);
  const [creating, setCreating] = useState(false);
  const [newStatus, setNewStatus] = useState<Status>("Open");
  const [dragOver, setDragOver] = useState<Status | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    let active = true;
    let loading = false;
    async function load() {
      if (loading) return;
      loading = true;
      try {
        const saved = localStorage.getItem(storageKey);
        if (saved) {
          const parsed: unknown = JSON.parse(saved);
          if (!Array.isArray(parsed) || !parsed.every(isTicket))
            throw new Error("Saved browser tickets could not be imported.");
          await request("/api/tickets/import", {
            method: "POST",
            body: JSON.stringify(parsed),
          });
          localStorage.removeItem(storageKey);
        }
        const records = await request<Ticket[]>("/api/tickets");
        if (active) {
          setTickets(records);
          setReady(true);
        }
      } catch (error) {
        if (active)
          setError(
            error instanceof Error ? error.message : "Unable to load tickets",
          );
      } finally {
        loading = false;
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
  function closeDialog() {
    setCreating(false);
    setSelected(null);
  }
  function create(status: Status = "Open") {
    setNewStatus(status);
    setSelected(null);
    setCreating(true);
  }
  async function move(id: string, status: Status) {
    try {
      const updated = await request<Ticket>(`/api/tickets/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      setTickets((current) =>
        current.map((ticket) => (ticket.id === id ? updated : ticket)),
      );
      setError("");
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Unable to update ticket",
      );
    }
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const data = Object.fromEntries(new FormData(event.currentTarget));
    setSaving(true);
    try {
      const saved = await request<Ticket>(
        selected ? `/api/tickets/${selected.id}` : "/api/tickets",
        {
          method: selected ? "PATCH" : "POST",
          body: JSON.stringify(data),
        },
      );
      setTickets((current) =>
        selected
          ? current.map((ticket) => (ticket.id === saved.id ? saved : ticket))
          : [saved, ...current],
      );
      setError("");
      closeDialog();
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Unable to save ticket",
      );
    } finally {
      setSaving(false);
    }
  }
  const filtered = tickets.filter(
    (ticket) =>
      `${ticket.title} ${ticket.customer} ${ticket.email} ${ticket.id}`
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      (priority === "All priorities" || ticket.priority === priority),
  );
  const counts = statuses.map(
    (status) => tickets.filter((ticket) => ticket.status === status).length,
  );
  const openCount = counts[0] + counts[1];

  function ticketCard(ticket: Ticket) {
    return (
      <button
        key={ticket.id}
        className="ticket-card"
        draggable
        onDragStart={(event) => {
          event.dataTransfer.setData("text/plain", ticket.id);
          event.dataTransfer.effectAllowed = "move";
        }}
        onDragEnd={() => setDragOver(null)}
        onClick={() => setSelected(ticket)}
      >
        <div className="card-top">
          <span className="ticket-id">{ticket.id}</span>
          <span className={`priority ${ticket.priority.toLowerCase()}`}>
            {ticket.priority}
          </span>
        </div>
        <h3>{ticket.title}</h3>
        <p className="excerpt">{ticket.description}</p>
        <div className="customer">
          <span className={`avatar avatar-${ticket.customer.length % 4}`}>
            {initials(ticket.customer)}
          </span>
          <span>{ticket.customer}</span>
        </div>
        <div className="card-bottom">
          <span>
            <Mail size={13} /> Support request
          </span>
          <time dateTime={ticket.createdAt}>
            {formatDate(ticket.createdAt)}
          </time>
        </div>
      </button>
    );
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a href="/" className="brand">
          <span className="brand-icon">
            <Headphones size={22} />
          </span>
          <span>
            Support<span className="brand-studio">Studio</span>
          </span>
        </a>
        <div className="workspace">
          <span className="workspace-icon">S</span>
          <div>
            <strong>Support workspace</strong>
            <span>Support workspace</span>
          </div>
        </div>
        <span className="nav-label">WORKSPACE</span>
        <nav aria-label="Main navigation">
          <button
            className={section === "overview" ? "nav-item active" : "nav-item"}
            onClick={() => setSection("overview")}
          >
            <LayoutDashboard size={19} /> Overview
          </button>
          <button
            className={section === "tickets" ? "nav-item active" : "nav-item"}
            onClick={() => setSection("tickets")}
          >
            <TicketIcon size={19} /> Tickets{" "}
            <span className="nav-count">{tickets.length}</span>
          </button>
          <button
            className={section === "leads" ? "nav-item active" : "nav-item"}
            onClick={() => setSection("leads")}
          >
            <Users size={19} /> Leads
          </button>
          <button
            className={section === "business" ? "nav-item active" : "nav-item"}
            onClick={() => setSection("business")}
          >
            <Building2 size={19} /> Business info
          </button>
        </nav>
        <div className="sidebar-bottom">
          <div className="local-indicator">
            <span /> {ready ? "Database connected" : "Connecting…"}
          </div>
          <p>Tickets and leads in one place.</p>
          <div className="profile">
            <span className="avatar">S</span>
            <div>
              <strong>Support admin</strong>
              <span>Support workspace</span>
            </div>
          </div>
        </div>
      </aside>
      <main>
        <header className="topbar">
          <div>
            Workspace <ChevronRight size={14} />
            <strong>
              {
                {
                  tickets: "Tickets",
                  overview: "Overview",
                  leads: "Leads",
                  business: "Business info",
                }[section]
              }
            </strong>
          </div>
          <span className="demo-label">Ticket workspace</span>
        </header>
        <div className="content">
          {section === "leads" ? (
            <LeadsPanel />
          ) : section === "business" ? (
            <BusinessPanel />
          ) : (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">CUSTOMER SUPPORT</div>
                  <h1>
                    {section === "tickets"
                      ? "Support tickets"
                      : "Workspace overview"}
                  </h1>
                  <p>
                    {section === "tickets"
                      ? "Track requests and keep every support ticket moving."
                      : "A clear view of the work that needs your attention."}
                  </p>
                </div>
                <button
                  className="primary-button"
                  disabled={!ready}
                  onClick={() => create()}
                >
                  <Plus size={18} /> Create ticket
                </button>
              </div>
              {error && (
                <div className="error" role="alert">
                  {error}
                </div>
              )}
              <div className="stats">
                {[
                  {
                    label: "Total tickets",
                    value: tickets.length,
                    icon: TicketIcon,
                    hint: "All support requests",
                    tone: "blue",
                  },
                  {
                    label: "Open",
                    value: counts[0],
                    icon: Circle,
                    hint: "Ready for a first response",
                    tone: "orange",
                  },
                  {
                    label: "In progress",
                    value: counts[1],
                    icon: Clock3,
                    hint: "Currently being worked on",
                    tone: "blue",
                  },
                  {
                    label: "Resolved",
                    value: counts[2],
                    icon: CircleCheck,
                    hint: "Help delivered",
                    tone: "green",
                  },
                ].map((stat) => (
                  <div className="stat" key={stat.label}>
                    <div className="stat-label">
                      {stat.label}
                      <span className={`stat-icon ${stat.tone}`}>
                        <stat.icon size={17} />
                      </span>
                    </div>
                    <strong>
                      {ready ? stat.value.toString().padStart(2, "0") : "—"}
                    </strong>
                    <span className="stat-hint">{stat.hint}</span>
                  </div>
                ))}
              </div>
              {section === "tickets" ? (
                <>
                  <div className="tickets-heading">
                    <h2>
                      All tickets <span>{tickets.length}</span>
                    </h2>
                    <span className="muted">
                      {openCount} awaiting resolution
                    </span>
                  </div>
                  <div className="toolbar">
                    <label className="search">
                      <Search size={18} />
                      <input
                        aria-label="Search tickets"
                        placeholder="Search tickets or customers…"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                      />
                      {query && (
                        <button
                          aria-label="Clear search"
                          onClick={() => setQuery("")}
                        >
                          <X size={15} />
                        </button>
                      )}
                    </label>
                    <div className="toolbar-right">
                      <label className="filter">
                        <SlidersHorizontal size={16} />
                        <select
                          aria-label="Filter by priority"
                          value={priority}
                          onChange={(event) => setPriority(event.target.value)}
                        >
                          <option>All priorities</option>
                          <option>High</option>
                          <option>Medium</option>
                          <option>Low</option>
                        </select>
                      </label>
                      <div className="view-switch" aria-label="Ticket view">
                        <button
                          aria-pressed={view === "board"}
                          className={view === "board" ? "selected" : ""}
                          onClick={() => setView("board")}
                        >
                          <Columns3 size={16} /> Board
                        </button>
                        <button
                          aria-pressed={view === "list"}
                          className={view === "list" ? "selected" : ""}
                          onClick={() => setView("list")}
                        >
                          <List size={16} /> List
                        </button>
                      </div>
                    </div>
                  </div>
                  {!ready ? (
                    <div className="empty">Loading your tickets…</div>
                  ) : view === "board" ? (
                    <div className="board">
                      {statuses.map((status, index) => {
                        const Icon = statusIcons[status];
                        const items = filtered.filter(
                          (ticket) => ticket.status === status,
                        );
                        return (
                          <section
                            key={status}
                            aria-label={`${status} tickets`}
                            className={`column column-${index} ${dragOver === status ? "drag-over" : ""}`}
                            onDragOver={(event) => {
                              event.preventDefault();
                              setDragOver(status);
                            }}
                            onDragLeave={(event) => {
                              if (
                                !event.currentTarget.contains(
                                  event.relatedTarget as Node,
                                )
                              )
                                setDragOver(null);
                            }}
                            onDrop={(event) => {
                              event.preventDefault();
                              move(
                                event.dataTransfer.getData("text/plain"),
                                status,
                              );
                              setDragOver(null);
                            }}
                          >
                            <div className="column-header">
                              <h3>
                                <Icon size={17} />
                                {status}
                                <span>{items.length}</span>
                              </h3>
                              <button
                                aria-label={`Create ${status.toLowerCase()} ticket`}
                                onClick={() => create(status)}
                              >
                                <Plus size={17} />
                              </button>
                            </div>
                            <div className="card-stack">
                              {items.map(ticketCard)}
                              {items.length === 0 && (
                                <div className="empty">
                                  <Inbox size={24} />
                                  <p>
                                    {query || priority !== "All priorities"
                                      ? "No matching tickets"
                                      : "No tickets here yet"}
                                  </p>
                                </div>
                              )}
                            </div>
                            <button
                              className="add-ticket"
                              onClick={() => create(status)}
                            >
                              <Plus size={15} /> Add ticket
                            </button>
                          </section>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>Ticket</th>
                            <th>Customer</th>
                            <th>Priority</th>
                            <th>Status</th>
                            <th>Created</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filtered.map((ticket) => (
                            <tr key={ticket.id}>
                              <td>
                                <button
                                  className="ticket-link"
                                  onClick={() => setSelected(ticket)}
                                >
                                  <span className="ticket-id">{ticket.id}</span>
                                  {ticket.title}
                                </button>
                              </td>
                              <td>{ticket.customer}</td>
                              <td>
                                <span
                                  className={`priority ${ticket.priority.toLowerCase()}`}
                                >
                                  {ticket.priority}
                                </span>
                              </td>
                              <td>
                                <select
                                  aria-label={`Status for ${ticket.id}`}
                                  value={ticket.status}
                                  onChange={(event) =>
                                    move(
                                      ticket.id,
                                      event.target.value as Status,
                                    )
                                  }
                                >
                                  {statuses.map((status) => (
                                    <option key={status}>{status}</option>
                                  ))}
                                </select>
                              </td>
                              <td>{formatDate(ticket.createdAt)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      {filtered.length === 0 && (
                        <div className="empty">No matching tickets</div>
                      )}
                    </div>
                  )}
                  <div className="board-footer">
                    <span>
                      {filtered.length} of {tickets.length} tickets
                    </span>
                    <span>
                      Drag tickets between columns, or open a ticket to change
                      its status.
                    </span>
                  </div>
                </>
              ) : (
                <section className="overview-panel">
                  <div className="panel-heading">
                    <div>
                      <h2>Needs your attention</h2>
                      <p>Open and in-progress support requests.</p>
                    </div>
                    <button
                      className="secondary-button"
                      onClick={() => setSection("tickets")}
                    >
                      View all tickets <ArrowUpRight size={16} />
                    </button>
                  </div>
                  {tickets
                    .filter((ticket) => ticket.status !== "Resolved")
                    .map((ticket) => (
                      <button
                        className="overview-row"
                        key={ticket.id}
                        onClick={() => setSelected(ticket)}
                      >
                        <span className="avatar">
                          {initials(ticket.customer)}
                        </span>
                        <div>
                          <strong>{ticket.title}</strong>
                          <span>
                            {ticket.customer} · {ticket.id}
                          </span>
                        </div>
                        <span
                          className={`priority ${ticket.priority.toLowerCase()}`}
                        >
                          {ticket.priority}
                        </span>
                        <ChevronRight size={16} />
                      </button>
                    ))}
                  {openCount === 0 && (
                    <div className="empty">You’re all caught up.</div>
                  )}
                </section>
              )}
            </>
          )}
        </div>
      </main>
      <dialog
        aria-labelledby="ticket-dialog-title"
        ref={dialog}
        onCancel={closeDialog}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeDialog();
        }}
      >
        {(creating || selected) && (
          <form onSubmit={submit} key={selected?.id ?? `new-${newStatus}`}>
            <div className="dialog-header">
              <div>
                <span className="eyebrow">
                  {selected?.id ?? "NEW SUPPORT REQUEST"}
                </span>
                <h2 id="ticket-dialog-title">
                  {selected ? "Ticket details" : "Create a ticket"}
                </h2>
              </div>
              <button
                type="button"
                className="icon-button"
                aria-label="Close ticket"
                onClick={closeDialog}
              >
                <X size={21} />
              </button>
            </div>
            <div className="form-body">
              <label>
                Subject
                <input
                  name="title"
                  autoFocus
                  required
                  maxLength={160}
                  placeholder="What can we help with?"
                  defaultValue={selected?.title}
                />
              </label>
              <div className="form-grid">
                <label>
                  Customer name
                  <input
                    name="customer"
                    required
                    maxLength={80}
                    placeholder="Full name"
                    defaultValue={selected?.customer}
                  />
                </label>
                <label>
                  Email address
                  <input
                    type="email"
                    name="email"
                    maxLength={254}
                    placeholder="name@example.com"
                    defaultValue={selected?.email}
                  />
                </label>
              </div>
              <label>
                Phone number
                <input
                  name="phone"
                  maxLength={40}
                  placeholder="Contact number (if email is unavailable)"
                  defaultValue={selected?.phone}
                />
              </label>
              <label>
                Description
                <textarea
                  name="description"
                  required
                  maxLength={5000}
                  rows={5}
                  placeholder="Describe the issue and any useful details…"
                  defaultValue={selected?.description}
                />
              </label>
              <div className="form-grid">
                <label>
                  Priority
                  <select
                    aria-label="Priority"
                    name="priority"
                    defaultValue={selected?.priority ?? "Medium"}
                  >
                    <option>Low</option>
                    <option>Medium</option>
                    <option>High</option>
                  </select>
                </label>
                <label>
                  Status
                  <select
                    aria-label="Status"
                    name="status"
                    defaultValue={selected?.status ?? newStatus}
                  >
                    {statuses.map((status) => (
                      <option key={status}>{status}</option>
                    ))}
                  </select>
                </label>
              </div>
              {error && (
                <div className="error" role="alert">
                  {error}
                </div>
              )}
            </div>
            <div className="dialog-footer">
              <button
                type="button"
                className="secondary-button"
                onClick={closeDialog}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="primary-button"
              >
                {saving
                  ? "Saving…"
                  : selected
                    ? "Save changes"
                    : "Create ticket"}
              </button>
            </div>
          </form>
        )}
      </dialog>
    </div>
  );
}
