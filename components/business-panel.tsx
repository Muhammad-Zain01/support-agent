"use client";
import { useEffect, useState, type FormEvent } from "react";
import { request } from "@/lib/client";
import { type Business } from "@/lib/models";
import { ErrorMessage, PageHeader } from "./ui";

export function BusinessPanel({
  onChange,
}: {
  /** Called with the information as it is loaded and saved. */
  onChange: (business: Business) => void;
}) {
  const [business, setBusiness] = useState<Business | null>(null);
  const [error, setError] = useState("");
  const [state, setState] = useState<"clean" | "edited" | "saved">("clean");
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    let active = true;
    request<Business>("/api/business")
      .then((data) => {
        if (active) {
          setBusiness(data);
          onChange(data);
        }
      })
      .catch((error) => {
        if (active) setError(error.message);
      });
    return () => {
      active = false;
    };
  }, [onChange]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const input = Object.fromEntries(new FormData(event.currentTarget));
    setSaving(true);
    setState("clean");
    try {
      const data = await request<Business>("/api/business", {
        method: "PUT",
        body: JSON.stringify(input),
      });
      setBusiness(data);
      onChange(data);
      setError("");
      // Anything typed while it was saving is still unsaved.
      setState((current) => (current === "clean" ? "saved" : current));
    } catch (error) {
      setState("edited");
      setError(
        error instanceof Error
          ? error.message
          : "Unable to save business information",
      );
    } finally {
      setSaving(false);
    }
  }
  return (
    <>
      <PageHeader
        title="Business information"
        description="What your agent can tell callers about your business."
      />
      <ErrorMessage>{error}</ErrorMessage>
      {business ? (
        <form
          className="card"
          onSubmit={submit}
          onChange={() => setState("edited")}
        >
          <section className="settings-row">
            <div>
              <h2>About your business</h2>
              <p>Introduce the business and how to reach you.</p>
            </div>
            <div className="fields">
              <label>
                Business name
                <input
                  name="name"
                  maxLength={120}
                  defaultValue={business.name}
                  placeholder="Your business name"
                />
              </label>
              <label>
                About
                <textarea
                  name="description"
                  rows={2}
                  maxLength={3000}
                  defaultValue={business.description}
                  placeholder="What your business does and who you help"
                />
              </label>
              <div className="field-pair">
                <label>
                  Contact email
                  <input
                    type="email"
                    name="email"
                    maxLength={254}
                    defaultValue={business.email}
                  />
                </label>
                <label>
                  Contact phone
                  <input
                    name="phone"
                    maxLength={40}
                    defaultValue={business.phone}
                  />
                </label>
              </div>
            </div>
          </section>
          <section className="settings-row">
            <div>
              <h2>Services and availability</h2>
              <p>Give the agent accurate details to share.</p>
            </div>
            <div className="fields">
              <label>
                Services
                <textarea
                  name="services"
                  rows={3}
                  maxLength={10000}
                  defaultValue={business.services}
                  placeholder="List the services you offer"
                />
              </label>
              <div className="field-pair">
                <label>
                  Business hours
                  <textarea
                    name="hours"
                    rows={3}
                    maxLength={2000}
                    defaultValue={business.hours}
                    placeholder="Include days, hours, and time zone"
                  />
                </label>
                <label>
                  Pricing guidance
                  <textarea
                    name="pricing"
                    rows={3}
                    maxLength={5000}
                    defaultValue={business.pricing}
                    placeholder="Approved prices, ranges, or how to request a quote"
                  />
                </label>
              </div>
            </div>
          </section>
          <section className="settings-row">
            <div>
              <h2>Common questions</h2>
              <p>Add a question and its approved answer on separate lines.</p>
            </div>
            <div className="fields">
              <label>
                FAQs
                <textarea
                  name="faqs"
                  rows={5}
                  maxLength={15000}
                  defaultValue={business.faqs}
                  placeholder={
                    "Q: How do I get a quote?\nA: Share your requirements and we will follow up."
                  }
                />
              </label>
            </div>
          </section>
          <div className="card-footer settings-footer">
            <span role="status">
              {state === "saved"
                ? "Changes saved."
                : state === "edited"
                  ? "You have unsaved changes."
                  : ""}
            </span>
            <button
              className="button primary"
              disabled={saving}
            >
              {saving ? "Saving…" : "Save changes"}
            </button>
          </div>
        </form>
      ) : (
        !error && (
          <div className="card" aria-busy="true">
            <div className="skeleton" />
            <div className="skeleton" />
          </div>
        )
      )}
    </>
  );
}
