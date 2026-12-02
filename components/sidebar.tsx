import {
  Building2,
  Headphones,
  House,
  Search,
  Ticket as TicketIcon,
  Users,
  type LucideIcon,
} from "lucide-react";

export type Section = "overview" | "tickets" | "leads" | "business";

export const navigation: {
  title: string;
  items: { id: Section; label: string; icon: LucideIcon }[];
}[] = [
  {
    title: "Workspace",
    items: [
      { id: "overview", label: "Overview", icon: House },
      { id: "tickets", label: "Tickets", icon: TicketIcon },
      { id: "leads", label: "Leads", icon: Users },
    ],
  },
  {
    title: "Agent",
    items: [{ id: "business", label: "Business info", icon: Building2 }],
  },
];

export function Brand() {
  return (
    <span className="brand">
      <span className="brand-mark">
        <Headphones size={17} aria-hidden />
      </span>
      Support Studio
    </span>
  );
}

export function Sidebar({
  section,
  counts,
  onNavigate,
  onSearch,
}: {
  section: Section;
  /** Work waiting in a section, shown beside its name. */
  counts: Partial<Record<Section, number>>;
  onNavigate: (section: Section) => void;
  onSearch: () => void;
}) {
  return (
    <div className="sidebar-content">
      <Brand />
      <button className="sidebar-search" onClick={onSearch}>
        <Search size={16} aria-hidden />
        Search
        <span className="keys" aria-hidden>
          <kbd>⌘</kbd>
          <kbd>K</kbd>
        </span>
      </button>
      <nav aria-label="Main navigation">
        {navigation.map((group) => (
          <div key={group.title}>
            <p>{group.title}</p>
            {group.items.map((item) => (
              <button
                key={item.id}
                className="nav-item"
                aria-current={item.id === section ? "page" : undefined}
                onClick={() => onNavigate(item.id)}
              >
                <item.icon size={16} aria-hidden />
                {item.label}
                {!!counts[item.id] && (
                  <span className="nav-count">{counts[item.id]}</span>
                )}
              </button>
            ))}
          </div>
        ))}
      </nav>
      <div className="profile">
        <span className="avatar" aria-hidden>
          SA
        </span>
        <div>
          <strong>Support admin</strong>
          <span>Support workspace</span>
        </div>
      </div>
    </div>
  );
}
