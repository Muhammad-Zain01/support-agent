"use client";

import { useEffect, useState } from "react";
import {
  ChevronRight,
  Menu,
  Moon,
  Plus,
  Search,
  Sun,
  Ticket as TicketIcon,
  Users,
} from "lucide-react";
import { request } from "@/lib/client";
import { shortId } from "@/lib/format";
import type { Business, Lead } from "@/lib/models";
import { isTicket, storageKey, type Status, type Ticket } from "@/lib/tickets";
import { useRecords } from "@/lib/use-records";
import { Brand, navigation, Sidebar, type Section } from "./sidebar";
import { BusinessPanel } from "./business-panel";
import { CommandMenu, type Command } from "./command-menu";
import { LeadSheet, LeadsPanel } from "./leads-panel";
import { OverviewPanel } from "./overview-panel";
import { TicketSheet } from "./ticket-sheet";
import { TicketsPanel } from "./tickets-panel";
import { ErrorMessage, Sheet } from "./ui";

/** Moves tickets saved by the browser-storage version into the database. */
async function importBrowserTickets() {
  const saved = localStorage.getItem(storageKey);
  if (!saved) return;
  const parsed: unknown = JSON.parse(saved);
  if (!Array.isArray(parsed) || !parsed.every(isTicket))
    throw new Error("Saved browser tickets could not be imported.");
  await request("/api/tickets/import", {
    method: "POST",
    body: JSON.stringify(parsed),
  });
  localStorage.removeItem(storageKey);
}

function toggleTheme() {
  const root = document.documentElement;
  const theme = root.dataset.theme === "dark" ? "light" : "dark";
  root.dataset.theme = theme;
  try {
    localStorage.setItem("theme", theme);
  } catch {
    // The theme still applies until the page is reloaded.
  }
}

/** Puts a saved record in the list: in place when it is there, on top when it is new. */
function upsert<T extends { id: string }>(records: T[], saved: T) {
  return records.some((record) => record.id === saved.id)
    ? records.map((record) => (record.id === saved.id ? saved : record))
    : [saved, ...records];
}

const messageOf = (error: unknown, fallback: string) =>
  error instanceof Error ? error.message : fallback;

export function Workspace() {
  const tickets = useRecords<Ticket>("/api/tickets", importBrowserTickets);
  const leads = useRecords<Lead>("/api/leads");
  const [business, setBusiness] = useState<Business | null>(null);
  const [section, setSection] = useState<Section>("overview");
  const [ticketSheet, setTicketSheet] = useState<{
    ticket?: Ticket;
    status?: Status;
  } | null>(null);
  const [leadSheet, setLeadSheet] = useState<{ lead?: Lead } | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    // Only feeds the setup list. Business info reports its own loading errors.
    request<Business>("/api/business")
      .then(setBusiness)
      .catch(() => {});
  }, []);
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "k")
        return;
      event.preventDefault();
      if (document.querySelector("dialog[open]:not(.command-menu)")) return;
      setSearchOpen((open) => !open);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function navigate(next: Section) {
    setSection(next);
    setMenuOpen(false);
    setActionError("");
    window.scrollTo(0, 0);
  }
  function search() {
    setMenuOpen(false);
    setSearchOpen(true);
  }
  async function moveTicket(id: string, status: Status) {
    const ticket = tickets.records.find((item) => item.id === id);
    if (!ticket || ticket.status === status) return;
    try {
      const saved = await request<Ticket>(`/api/tickets/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      tickets.setRecords((current) => upsert(current, saved));
      setActionError("");
    } catch (error) {
      setActionError(messageOf(error, "Unable to update ticket"));
    }
  }
  async function moveLead(id: string, status: Lead["status"]) {
    try {
      const saved = await request<Lead>(`/api/leads/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      leads.setRecords((current) => upsert(current, saved));
      setActionError("");
    } catch (error) {
      setActionError(messageOf(error, "Unable to update lead"));
    }
  }

  const createTicket = (status?: Status) => setTicketSheet({ status });
  const openTicket = (ticket: Ticket) => setTicketSheet({ ticket });
  const here = navigation
    .flatMap((group) =>
      group.items.map((item) => ({ ...item, group: group.title })),
    )
    .find((item) => item.id === section)!;
  const sidebar = (
    <Sidebar
      section={section}
      counts={{
        tickets: tickets.records.filter((item) => item.status !== "Resolved")
          .length,
        leads: leads.records.filter((item) => item.status === "New").length,
      }}
      onNavigate={navigate}
      onSearch={search}
    />
  );
  const commands: Command[] = [
    ...navigation.flatMap((group) =>
      group.items.map((item) => ({
        id: `go-${item.id}`,
        label: item.label,
        group: "Pages",
        icon: <item.icon size={16} aria-hidden />,
        run: () => navigate(item.id),
      })),
    ),
    {
      id: "new-ticket",
      label: "Create ticket",
      group: "Actions",
      icon: <Plus size={16} aria-hidden />,
      run: () => createTicket(),
    },
    {
      id: "new-lead",
      label: "Add lead",
      group: "Actions",
      icon: <Plus size={16} aria-hidden />,
      run: () => setLeadSheet({}),
    },
    {
      id: "theme",
      label: "Switch between light and dark",
      group: "Actions",
      icon: <Sun size={16} aria-hidden />,
      run: toggleTheme,
    },
    ...tickets.records.map((ticket) => ({
      id: ticket.id,
      label: ticket.title,
      detail: `${ticket.customer}, ${shortId(ticket.id)}`,
      group: "Tickets",
      icon: <TicketIcon size={16} aria-hidden />,
      searchOnly: true,
      run: () => openTicket(ticket),
    })),
    ...leads.records.map((lead) => ({
      id: lead.id,
      label: lead.name,
      detail: lead.interest,
      group: "Leads",
      icon: <Users size={16} aria-hidden />,
      searchOnly: true,
      run: () => setLeadSheet({ lead }),
    })),
  ];
  const error =
    actionError ||
    (section !== "leads" && section !== "business" && tickets.error) ||
    (section === "leads" || section === "overview" ? leads.error : "");

  return (
    <div className="app-shell">
      <aside className="sidebar">{sidebar}</aside>
      <div className="panel">
        <header className="topbar">
          <button
            className="icon-button topbar-menu"
            aria-label="Open the menu"
            onClick={() => setMenuOpen(true)}
          >
            <Menu size={18} />
          </button>
          <Brand />
          <div className="breadcrumb">
            {here.group}
            <ChevronRight size={14} aria-hidden />
            <strong>{here.label}</strong>
          </div>
          <button
            className="icon-button topbar-search"
            aria-label="Search"
            onClick={search}
          >
            <Search size={16} />
          </button>
          <button
            className="icon-button theme-toggle"
            aria-label="Switch between light and dark"
            title="Light or dark"
            onClick={toggleTheme}
          >
            <Sun size={16} />
            <Moon size={16} />
          </button>
        </header>
        <main>
          <ErrorMessage>{error}</ErrorMessage>
          {section === "overview" && (
            <OverviewPanel
              tickets={tickets.records}
              leads={leads.records}
              business={business}
              ready={tickets.ready && leads.ready}
              onNavigate={navigate}
              onCreate={createTicket}
              onAddLead={() => setLeadSheet({})}
              onOpen={openTicket}
            />
          )}
          {section === "tickets" && (
            <TicketsPanel
              tickets={tickets.records}
              ready={tickets.ready}
              onCreate={createTicket}
              onOpen={openTicket}
              onMove={moveTicket}
            />
          )}
          {section === "leads" && (
            <LeadsPanel
              leads={leads.records}
              ready={leads.ready}
              onCreate={() => setLeadSheet({})}
              onOpen={(lead) => setLeadSheet({ lead })}
              onMove={moveLead}
            />
          )}
          {section === "business" && <BusinessPanel onChange={setBusiness} />}
        </main>
      </div>
      <Sheet
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        title="Menu"
        side="left"
      >
        {sidebar}
      </Sheet>
      <TicketSheet
        open={ticketSheet !== null}
        ticket={ticketSheet?.ticket}
        status={ticketSheet?.status}
        onClose={() => setTicketSheet(null)}
        onSaved={(saved) =>
          tickets.setRecords((current) => upsert(current, saved))
        }
      />
      <LeadSheet
        open={leadSheet !== null}
        lead={leadSheet?.lead}
        onClose={() => setLeadSheet(null)}
        onSaved={(saved) =>
          leads.setRecords((current) => upsert(current, saved))
        }
      />
      <CommandMenu
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        commands={commands}
      />
    </div>
  );
}
