export const statuses = ["Open", "In Progress", "Resolved"] as const;
export type Status = (typeof statuses)[number];
export type Ticket = {
  id: string;
  title: string;
  description: string;
  customer: string;
  email: string;
  phone?: string;
  priority: "Low" | "Medium" | "High";
  status: Status;
  createdAt: string;
};
export const storageKey = "support-studio-tickets-v1";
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
