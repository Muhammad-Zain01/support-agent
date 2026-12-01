"use client";
import { useEffect, useState, type FormEvent } from "react";
import { Save } from "lucide-react";
import { request } from "@/lib/client";
import { type Business } from "@/lib/models";

export function BusinessPanel() {
  const [business, setBusiness] = useState<Business | null>(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    let active = true;
    request<Business>("/api/business")
      .then((data) => {
        if (active) setBusiness(data);
      })
      .catch((error) => {
        if (active) setError(error.message);
      });
    return () => {
      active = false;
    };
  }, []);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const input = Object.fromEntries(new FormData(event.currentTarget));
    setSaving(true);
    setSaved(false);
    try {
      setBusiness(
        await request<Business>("/api/business", {
          method: "PUT",
          body: JSON.stringify(input),
        }),
      );
      setError("");
      setSaved(true);
    } catch (error) {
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
      <div className="page-heading">
        <div>
          <h1>Business information</h1>
          <p>The details your agent can use to answer callers’ questions.</p>
        </div>
      </div>
      {error && (
        <div className="error" role="alert">
          {error}
        </div>
      )}
      {business ? (
        <form
          className="business-form"
          onSubmit={submit}
          onChange={() => setSaved(false)}
        >
          <section className="business-section">
            <div>
              <h2>About your business</h2>
              <p>Introduce the business and how to reach you.</p>
            </div>
            <div className="form-body">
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
              <div className="form-grid">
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
          <section className="business-section">
            <div>
              <h2>Services and availability</h2>
              <p>Give the agent accurate details to share.</p>
            </div>
            <div className="form-body">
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
              <div className="form-grid">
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
          <section className="business-section">
            <div>
              <h2>Common questions</h2>
              <p>Add a question and its approved answer on separate lines.</p>
            </div>
            <div className="form-body">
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
          <div className="business-actions">
            <span role="status">
              {saved ? "Business information saved." : ""}
            </span>
            <button className="primary-button" disabled={saving}>
              <Save size={16} />
              {saving ? "Saving…" : "Save information"}
            </button>
          </div>
        </form>
      ) : (
        !error && <div className="empty">Loading business information…</div>
      )}
    </>
  );
}
