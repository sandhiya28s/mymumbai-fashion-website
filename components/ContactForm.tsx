"use client";

import { useState } from "react";
import PhoneField from "@/components/PhoneField";

export default function ContactForm({
  eyebrow = "Need a hand?",
  title = "Contact MyMumbai",
  description = "Send a question about a product, the showroom or available services.",
}: {
  eyebrow?: string;
  title?: string;
  description?: string;
}) {
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    setLoading(true);
    setError("");
    const form = new FormData(formElement);
    const body = Object.fromEntries(form.entries());

    body.phone = `${body.countryCode} ${body.phone}`;
    delete body.countryCode;

    try {
      const response = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        setError("Your details could not be sent. Please try again.");
        return;
      }

      setSent(true);
      formElement.reset();
    } catch (requestError) {
      console.error("Failed to submit contact form", requestError);
      setError("Your details could not be sent. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      className="home-contact-section mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10"
      id="contact"
    >
      <div className="home-contact-heading">
        <p className="home-eyebrow">{eyebrow}</p>

        <h2 className="font-serif text-2xl font-bold text-[var(--maroon)] md:text-3xl">
          {title}
        </h2>

        <p className="text-sm">{description}</p>
      </div>

      {sent ? (
        <p className="rounded-md border border-[var(--gold)] bg-white p-4 text-center text-sm font-semibold text-[var(--maroon)]">
          Your details were sent successfully!
        </p>
      ) : (
        <form
          onSubmit={submit}
          className="grid w-full min-w-0 grid-cols-1 gap-4 rounded-lg border border-[var(--gold)]/30 bg-white p-4 shadow-sm sm:p-6 md:grid-cols-2"
        >
          {/* Hidden spam protection field */}
          <input
            name="website"
            tabIndex={-1}
            autoComplete="off"
            className="hidden"
            aria-hidden="true"
          />

          {/* Name */}
          <label className="block min-w-0 text-sm font-semibold">
            Name *
            <input
              required
              name="name"
              type="text"
              autoComplete="name"
              className="mt-1.5 block w-full min-w-0 rounded border border-black/15 px-3 py-3 text-sm"
            />
          </label>

          {/* Phone */}
          <PhoneField />

          {/* Email */}
          <label className="block min-w-0 text-sm font-semibold">
            Email *
            <input
              required
              type="email"
              name="email"
              autoComplete="email"
              className="mt-1.5 block w-full min-w-0 rounded border border-black/15 px-3 py-3 text-sm"
            />
          </label>

          {/* Subject */}
          <label className="block min-w-0 text-sm font-semibold">
            Subject
            <input
              name="subject"
              type="text"
              className="mt-1.5 block w-full min-w-0 rounded border border-black/15 px-3 py-3 text-sm"
            />
          </label>

          {/* Message */}
          <label className="block min-w-0 text-sm font-semibold md:col-span-2">
            Message
            <textarea
              name="message"
              rows={4}
              className="mt-1.5 block w-full min-w-0 resize-y rounded border border-black/15 px-3 py-3 text-sm leading-6"
            />
          </label>

          {/* Error message */}
          {error && (
            <p
              role="alert"
              className="w-full min-w-0 break-words text-sm text-red-700 md:col-span-2"
            >
              {error}
            </p>
          )}

          {/* Submit button */}
          <div className="w-full min-w-0 md:col-span-2 md:flex md:justify-center">
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded bg-[var(--maroon)] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#5f1721] disabled:cursor-not-allowed disabled:opacity-60 md:w-auto"
            >
              {loading ? "Sending..." : "Send"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
