import { z } from "zod";
export const leadStatuses = ["New", "Contacted", "Closed"] as const;
const text = (max: number) => z.string().trim().max(max);
const email = text(254).refine(
  (value) => value === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
  "Enter a valid email address",
);
export const ticketInput = z
  .object({
    title: text(160).min(1),
    customer: text(80).min(1),
    email: email.default(""),
    phone: text(40).default(""),
    description: text(5000).min(1),
    priority: z.enum(["Low", "Medium", "High"]).default("Medium"),
    status: z.enum(["Open", "In Progress", "Resolved"]).default("Open"),
  })
  .refine(
    (value) => Boolean(value.email || value.phone),
    "Provide an email or phone number",
  );
export const leadInput = z
  .object({
    name: text(80).min(1),
    email: email.default(""),
    phone: text(40).default(""),
    interest: text(160).min(1),
    summary: text(5000).min(1),
    status: z.enum(leadStatuses).default("New"),
  })
  .refine(
    (value) => Boolean(value.email || value.phone),
    "Provide an email or phone number",
  );
export type Lead = z.infer<typeof leadInput> & {
  id: string;
  createdAt: string;
};
export const businessInput = z.object({
  name: text(120),
  description: text(3000),
  services: text(10000),
  hours: text(2000),
  pricing: text(5000),
  faqs: text(15000),
  email,
  phone: text(40),
});
export type Business = z.infer<typeof businessInput>;
export const emptyBusiness: Business = {
  name: "",
  description: "",
  services: "",
  hours: "",
  pricing: "",
  faqs: "",
  email: "",
  phone: "",
};
