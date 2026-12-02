"use client";

import {
  ArrowRight,
  Check,
  Circle,
  CircleCheck,
  Clock3,
  Inbox,
  Plus,
  Users,
} from "lucide-react";
import { plural, shortId, timeAgo } from "@/lib/format";
import type { Business, Lead } from "@/lib/models";
import type { Ticket } from "@/lib/tickets";
import { BarChart } from "./bar-chart";
import type { Section } from "./sidebar";
import {
  Avatar,
  Badge,
  EmptyState,
  PageHeader,
  priorityTone,
  statusTone,
} from "./ui";

const DAYS = 14;
const priorities = ["High", "Medium", "Low"] as const;

/** Tickets created on each of the last days, today last. */
function perDay(tickets: Ticket[]) {
  return Array.from({ length: DAYS }, (_, index) => {
    const day = new Date();
    day.setDate(day.getDate() - (DAYS - 1 - index));
    return {
      label: day.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      value: tickets.filter(
        (ticket) =>
          new Date(ticket.createdAt).toDateString() === day.toDateString(),
      ).length,
    };
  });
}

export function OverviewPanel({
  tickets,
  leads,
  business,
  ready,
  onNavigate,
  onCreate,
  onAddLead,
  onOpen,
}: {
  tickets: Ticket[];
  leads: Lead[];
  business: Business | null;
  ready: boolean;
  onNavigate: (section: Section) => void;
  onCreate: () => void;
  onAddLead: () => void;
  onOpen: (ticket: Ticket) => void;
}) {
  const open = tickets.filter((ticket) => ticket.status === "Open");
  const started = tickets.filter((ticket) => ticket.status === "In Progress");
  const resolved = tickets.length - open.length - started.length;
  const newLeads = leads.filter((lead) => lead.status === "New");
  // The most urgent first, then the one that has waited longest.
  const waiting = [...open, ...started].sort(
    (a, b) =>
      priorities.indexOf(a.priority) - priorities.indexOf(b.priority) ||
      Date.parse(a.createdAt) - Date.parse(b.createdAt),
  );
  const days = perDay(tickets);
  const received = days.reduce((sum, day) => sum + day.value, 0);
  const highOpen = open.filter((ticket) => ticket.priority === "High").length;
  const resolvedShare = tickets.length
    ? Math.round((resolved / tickets.length) * 100)
    : 0;
  const oldest = started.reduce<Ticket | null>(
    (found, ticket) =>
      !found || ticket.createdAt < found.createdAt ? ticket : found,
    null,
  );
  const steps = [
    {
      title: "Add your business information",
      detail: "Your agent answers callers with it.",
      done: Boolean(business?.name && business.services),
      run: () => onNavigate("business"),
    },
    {
      title: "Create a ticket",
      detail: "Or let your agent create one on a call.",
      done: tickets.length > 0,
      run: () => onCreate(),
    },
    {
      title: "Add a lead",
      detail: "Keep every enquiry ready for follow-up.",
      done: leads.length > 0,
      run: onAddLead,
    },
  ];
  const stats = [
    {
      label: "Open",
      value: open.length,
      unit: open.length === 1 ? "ticket" : "tickets",
      icon: Circle,
      section: "tickets" as const,
      footer: highOpen ? (
        <Badge tone="danger">{highOpen} high priority</Badge>
      ) : (
        open.length ? "None are high priority" : "Nothing open"
      ),
    },
    {
      label: "In progress",
      value: started.length,
      unit: started.length === 1 ? "ticket" : "tickets",
      icon: Clock3,
      section: "tickets" as const,
      footer: oldest
        ? `Oldest created ${timeAgo(oldest.createdAt).toLowerCase()}`
        : "Nothing in progress",
    },
    {
      label: "Resolved",
      value: resolved,
      unit: `of ${tickets.length}`,
      icon: CircleCheck,
      section: "tickets" as const,
      footer: (
        <>
          <span className="progress" aria-hidden>
            <span style={{ width: `${resolvedShare}%` }} />
          </span>
          {resolvedShare}%
        </>
      ),
    },
    {
      label: "New leads",
      value: newLeads.length,
      unit: `of ${leads.length}`,
      icon: Users,
      section: "leads" as const,
      footer: newLeads.length
        ? "Waiting for a first contact"
        : leads.length
          ? "All contacted"
          : "No leads yet",
    },
  ];

  return (
    <>
      <PageHeader
        title="Overview"
        description="What needs attention across your support workspace."
      >
        <button
          className="button primary"
          disabled={!ready}
          onClick={() => onCreate()}
        >
          <Plus size={16} aria-hidden /> Create ticket
        </button>
      </PageHeader>
      <div className="stats">
        {stats.map((stat) => (
          <button
            key={stat.label}
            className="stat"
            onClick={() => onNavigate(stat.section)}
          >
            <span className="stat-top">
              {stat.label}
              <span className="stat-icon">
                <stat.icon size={16} aria-hidden />
              </span>
            </span>
            <span className="stat-value">
              <strong>{ready ? stat.value : "–"}</strong>
              {ready && stat.unit}
            </span>
            <span className="stat-footer">{ready ? stat.footer : "Loading"}</span>
          </button>
        ))}
      </div>
      <div className="overview-grid">
        <section className="card">
          <div className="card-header">
            <div>
              <h2>Tickets created</h2>
              <p>
                {ready
                  ? `${plural(received, "ticket")} in the last ${DAYS} days.`
                  : `Each day for the last ${DAYS} days.`}
              </p>
            </div>
          </div>
          {ready && received > 0 ? (
            <BarChart
              caption={`Tickets created in the last ${DAYS} days`}
              unit="ticket"
              data={days}
            />
          ) : (
            <EmptyState
              icon={<Inbox size={20} />}
              title={ready ? "Nothing to chart yet" : "Loading tickets"}
              description={
                ready
                  ? `No tickets were created in the last ${DAYS} days.`
                  : undefined
              }
            />
          )}
        </section>
        {ready && business && steps.every((step) => step.done) ? (
          <section className="card">
            <div className="card-header">
              <div>
                <h2>Waiting by priority</h2>
                <p>Open and in-progress tickets.</p>
              </div>
            </div>
            <dl className="priority-list">
              {priorities.map((priority) => {
                const count = waiting.filter(
                  (ticket) => ticket.priority === priority,
                ).length;
                return (
                  <div key={priority}>
                    <dt>{priority}</dt>
                    <dd>{count}</dd>
                    <span className="progress" aria-hidden>
                      <span
                        className={`fill-${priorityTone[priority]}`}
                        style={{
                          width: `${waiting.length ? (count / waiting.length) * 100 : 0}%`,
                        }}
                      />
                    </span>
                  </div>
                );
              })}
            </dl>
          </section>
        ) : (
          <section className="card">
            <div className="card-header">
              <div>
                <h2>Set up your workspace</h2>
                <p>
                  {steps.filter((step) => step.done).length} of {steps.length}{" "}
                  done.
                </p>
              </div>
            </div>
            <ul className="checklist">
              {steps.map((step) => (
                <li key={step.title} className={step.done ? "done" : undefined}>
                  <span className="check" aria-hidden>
                    {step.done && <Check size={12} strokeWidth={3} />}
                  </span>
                  {step.done ? (
                    <span>
                      <strong>{step.title}</strong>
                      <small>Done</small>
                    </span>
                  ) : (
                    <button disabled={!ready} onClick={step.run}>
                      <strong>{step.title}</strong>
                      <small>{step.detail}</small>
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
      <section className="card">
        <div className="card-header">
          <div>
            <h2>Needs your attention</h2>
            <p>Highest priority first, then longest waiting.</p>
          </div>
          <button
            className="button ghost"
            onClick={() => onNavigate("tickets")}
          >
            All tickets <ArrowRight size={14} aria-hidden />
          </button>
        </div>
        {waiting.length === 0 ? (
          <EmptyState
            icon={<CircleCheck size={20} />}
            title={ready ? "No tickets waiting" : "Loading tickets"}
            description={
              ready
                ? "Open and in-progress tickets appear here."
                : undefined
            }
          />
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
                {waiting.slice(0, 6).map((ticket) => (
                  <tr key={ticket.id}>
                    <td className="wide">
                      <button
                        className="row-link"
                        onClick={() => onOpen(ticket)}
                      >
                        <strong>{ticket.title}</strong>
                        <span className="record-id">{shortId(ticket.id)}</span>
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
                      <Badge tone={statusTone[ticket.status]}>
                        {ticket.status}
                      </Badge>
                    </td>
                    <td className="end muted">{timeAgo(ticket.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {waiting.length > 6 && (
          <div className="card-footer">
            Showing 6 of {waiting.length} waiting tickets
          </div>
        )}
      </section>
    </>
  );
}
