export const statuses = ["Open", "In Progress", "Resolved"] as const;
export type Status = (typeof statuses)[number];
export type Ticket = {
  id: string;
  title: string;
  description: string;
  customer: string;
  email: string;
  priority: "Low" | "Medium" | "High";
  status: Status;
  createdAt: string;
};
export const storageKey = "support-studio-tickets-v1";
export const sampleTickets: Ticket[] = [
  {
    id: "TK-1001",
    title: "Unable to sign in to my account",
    description:
      "The password reset link expires as soon as I open it. I have tried requesting a new link twice and still cannot access my account.",
    customer: "Olivia Rhye",
    email: "olivia@example.com",
    priority: "High",
    status: "Open",
    createdAt: "2026-12-01T09:20:00Z",
  },
  {
    id: "TK-1002",
    title: "Update the email on my account",
    description:
      "I recently changed my work email and would like to update my account details.",
    customer: "Phoenix Baker",
    email: "phoenix@example.com",
    priority: "Low",
    status: "Open",
    createdAt: "2026-12-01T08:45:00Z",
  },
  {
    id: "TK-1003",
    title: "Invoice shows an incorrect address",
    description:
      "The latest invoice still has our old billing address. Please help us get a corrected copy.",
    customer: "Lana Steiner",
    email: "lana@example.com",
    priority: "Medium",
    status: "Open",
    createdAt: "2026-12-01T08:10:00Z",
  },
  {
    id: "TK-1004",
    title: "Export gets stuck while downloading",
    description:
      "The export starts but never finishes. It happens with both CSV and PDF downloads.",
    customer: "Demi Wilkinson",
    email: "demi@example.com",
    priority: "High",
    status: "In Progress",
    createdAt: "2026-11-30T14:30:00Z",
  },
  {
    id: "TK-1005",
    title: "Help inviting a new teammate",
    description:
      "My teammate has not received their invitation email. We have checked the spam folder.",
    customer: "Drew Cano",
    email: "drew@example.com",
    priority: "Medium",
    status: "In Progress",
    createdAt: "2026-11-30T10:15:00Z",
  },
  {
    id: "TK-1006",
    title: "Notifications are arriving twice",
    description:
      "Every notification appeared twice. Updating the notification preferences fixed the issue.",
    customer: "Natali Craig",
    email: "natali@example.com",
    priority: "Low",
    status: "Resolved",
    createdAt: "2026-11-29T12:00:00Z",
  },
  {
    id: "TK-1007",
    title: "Where can I download my invoice?",
    description:
      "Helped the customer locate the invoice in their account billing section.",
    customer: "Andi Lane",
    email: "andi@example.com",
    priority: "Low",
    status: "Resolved",
    createdAt: "2026-11-29T09:00:00Z",
  },
];
export function isTicket(value: unknown): value is Ticket {
  if (!value || typeof value !== "object") return false;
  const t = value as Ticket;
  return (
    ["id", "title", "description", "customer", "email", "createdAt"].every(
      (key) => typeof t[key as keyof Ticket] === "string",
    ) &&
    statuses.includes(t.status) &&
    ["Low", "Medium", "High"].includes(t.priority) &&
    Number.isFinite(Date.parse(t.createdAt))
  );
}
