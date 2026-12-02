"use client";

import { useState } from "react";
import {
  Circle,
  CircleCheck,
  Clock3,
  Columns3,
  Inbox,
  List,
  Plus,
} from "lucide-react";
import { formatDate, plural, shortId, timeAgo } from "@/lib/format";
import { statuses, type Status, type Ticket } from "@/lib/tickets";
import {
  Avatar,
  Badge,
  EmptyState,
  PageHeader,
  priorityTone,
  SearchInput,
  Segmented,
  StatusSelect,
  statusTone,
} from "./ui";

const statusIcons = {
  Open: Circle,
  "In Progress": Clock3,
  Resolved: CircleCheck,
};

export function TicketsPanel({
  tickets,
  ready,
  onCreate,
  onOpen,
  onMove,
}: {
  tickets: Ticket[];
  ready: boolean;
  onCreate: (status?: Status) => void;
  onOpen: (ticket: Ticket) => void;
  onMove: (id: string, status: Status) => void;
}) {
  const [view, setView] = useState<"board" | "list">("board");
  const [query, setQuery] = useState("");
  const [priority, setPriority] = useState("All");
  const [dragOver, setDragOver] = useState<Status | null>(null);
  const filtering = query !== "" || priority !== "All";
  const filtered = tickets.filter(
    (ticket) =>
      `${ticket.title} ${ticket.customer} ${ticket.email} ${ticket.phone ?? ""} ${ticket.id}`
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      (priority === "All" || ticket.priority === priority),
  );
  const clearFilters = (
    <button
      className="button"
      onClick={() => {
        setQuery("");
        setPriority("All");
      }}
    >
      Clear filters
    </button>
  );

  return (
    <>
      <PageHeader
        title="Tickets"
        description={
          view === "board"
            ? "Drag a ticket to another column, or open it, to change its status."
            : "Every support request, newest first."
        }
      >
        <button
          className="button primary"
          disabled={!ready}
          onClick={() => onCreate()}
        >
          <Plus size={16} aria-hidden /> Create ticket
        </button>
      </PageHeader>
      <div className="toolbar">
        <SearchInput
          label="Search tickets"
          value={query}
          onChange={setQuery}
        />
        <label className="select-box">
          Priority
          <select
            value={priority}
            onChange={(event) => setPriority(event.target.value)}
          >
            <option>All</option>
            <option>High</option>
            <option>Medium</option>
            <option>Low</option>
          </select>
        </label>
        <span className="toolbar-count" role="status">
          {filtering
            ? `${filtered.length} of ${plural(tickets.length, "ticket")}`
            : plural(tickets.length, "ticket")}
        </span>
        <Segmented
          label="Ticket view"
          value={view}
          onChange={setView}
          options={[
            {
              value: "board",
              label: (
                <>
                  <Columns3 size={14} aria-hidden /> Board
                </>
              ),
            },
            {
              value: "list",
              label: (
                <>
                  <List size={14} aria-hidden /> List
                </>
              ),
            },
          ]}
        />
      </div>
      {!ready ? (
        <div className="board" aria-label="Loading tickets" aria-busy="true">
          {statuses.map((status) => (
            <div className="column" key={status}>
              <div className="skeleton" />
              <div className="skeleton" />
            </div>
          ))}
        </div>
      ) : view === "board" ? (
        <div className="board">
          {statuses.map((status) => {
            const Icon = statusIcons[status];
            const items = filtered.filter((ticket) => ticket.status === status);
            return (
              <section
                key={status}
                aria-label={`${status} tickets`}
                className={dragOver === status ? "column drag-over" : "column"}
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragOver(status);
                }}
                onDragLeave={(event) => {
                  if (
                    !event.currentTarget.contains(event.relatedTarget as Node)
                  )
                    setDragOver(null);
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  onMove(event.dataTransfer.getData("text/plain"), status);
                  setDragOver(null);
                }}
              >
                <div className="column-header">
                  <h2>
                    <Icon
                      size={16}
                      className={`ink-${statusTone[status]}`}
                      aria-hidden
                    />
                    {status}
                    <span>{items.length}</span>
                  </h2>
                  <button
                    className="icon-button"
                    aria-label={`Create ${status.toLowerCase()} ticket`}
                    onClick={() => onCreate(status)}
                  >
                    <Plus size={16} />
                  </button>
                </div>
                {items.map((ticket) => (
                  <button
                    key={ticket.id}
                    className="ticket-card"
                    draggable
                    onDragStart={(event) => {
                      event.dataTransfer.setData("text/plain", ticket.id);
                      event.dataTransfer.effectAllowed = "move";
                    }}
                    onDragEnd={() => setDragOver(null)}
                    onClick={() => onOpen(ticket)}
                  >
                    <span className="ticket-card-top">
                      <span className="record-id">{shortId(ticket.id)}</span>
                      <Badge tone={priorityTone[ticket.priority]}>
                        {ticket.priority}
                      </Badge>
                    </span>
                    <strong>{ticket.title}</strong>
                    <span className="excerpt">{ticket.description}</span>
                    <span className="ticket-card-bottom">
                      <Avatar name={ticket.customer} />
                      <span>{ticket.customer}</span>
                      <time
                        dateTime={ticket.createdAt}
                        title={formatDate(ticket.createdAt)}
                      >
                        {timeAgo(ticket.createdAt)}
                      </time>
                    </span>
                  </button>
                ))}
                {items.length === 0 && (
                  <p className="column-empty">
                    {filtering
                      ? "No matching tickets"
                      : `No ${status.toLowerCase()} tickets`}
                  </p>
                )}
              </section>
            );
          })}
        </div>
      ) : (
        <div className="card">
          {filtered.length === 0 ? (
            <EmptyState
              icon={<Inbox size={20} />}
              title={filtering ? "No matching tickets" : "No tickets yet"}
              description={
                filtering
                  ? "Try another search or priority."
                  : "Tickets appear here when your agent or your team creates one."
              }
            >
              {filtering && clearFilters}
            </EmptyState>
          ) : (
            <div className="table-scroll">
              <table className="table">
                <thead>
                  <tr>
                    <th>Ticket</th>
                    <th>Customer</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th className="end">Created</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((ticket) => (
                    <tr key={ticket.id}>
                      <td className="wide">
                        <button
                          className="row-link"
                          onClick={() => onOpen(ticket)}
                        >
                          <strong>{ticket.title}</strong>
                          <span className="record-id">
                            {shortId(ticket.id)}
                          </span>
                        </button>
                      </td>
                      <td>
                        <span className="person">
                          <Avatar name={ticket.customer} />
                          {ticket.customer}
                        </span>
                      </td>
                      <td>
                        <Badge tone={priorityTone[ticket.priority]}>
                          {ticket.priority}
                        </Badge>
                      </td>
                      <td>
                        <StatusSelect
                          label={`Status for ${ticket.title}`}
                          value={ticket.status}
                          options={statuses}
                          onChange={(status) => onMove(ticket.id, status)}
                        />
                      </td>
                      <td className="end muted">
                        {formatDate(ticket.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </>
  );
}
