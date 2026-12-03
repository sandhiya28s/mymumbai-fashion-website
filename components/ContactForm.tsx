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
      const response = await fetch("/api/enquiries", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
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
    <section className="home-contact-section mx-auto max-w-5xl px-4 py-10" id="contact">
      <div className="home-contact-heading mb-8 max-w-none text-left">
        <p className="home-eyebrow">{eyebrow}</p>
        <h2 className="font-serif text-2xl font-bold text-[var(--maroon)] md:text-3xl">{title}</h2>
        <p className="text-sm">{description}</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-4 items-stretch h-[420px]">
        <div className="flex flex-col h-full min-h-0">
          <iframe
            src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3983.849777342875!2d101.76731027353448!3d3.134363696841088!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x31cc36eb8c87100b%3A0x53b9285cb663a20c!2sMyMumbai%20Fashion%20%26%20Designs!5e0!3m2!1sen!2sin!4v1796272483010!5m2!1sen!2sin"
            className="w-full h-full rounded-lg"
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            title="MyMumbai Fashion & Designs location"
          />
        </div>
        <div className="flex flex-col h-full min-h-0">
          {sent ? (
            <p className="rounded-md border border-[var(--gold)] bg-white p-4 text-center font-semibold text-[var(--maroon)] text-sm">Your details were sent successfully!</p>
          ) : (
            <form onSubmit={submit} className="flex-1 grid gap-3 rounded-lg border border-[var(--gold)]/30 bg-white p-4 shadow-sm md:grid-cols-2 md:p-6">
              <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
              <label className="min-w-0 text-sm font-semibold">Name *<input required name="name" className="mt-1.5 w-full rounded border border-black/15 px-3 py-2.5 text-sm" /></label>
              <PhoneField />
              <label className="min-w-0 text-sm font-semibold">Email *<input required type="email" name="email" className="mt-1.5 w-full rounded border border-black/15 px-3 py-2.5 text-sm" /></label>
              <label className="min-w-0 text-sm font-semibold">Subject<input name="subject" className="mt-1.5 w-full rounded border border-black/15 px-3 py-2.5 text-sm" /></label>
              <label className="min-w-0 text-sm font-semibold md:col-span-2">Message<textarea name="message" rows={4} className="mt-1.5 w-full rounded border border-black/15 px-3 py-2.5 text-sm" /></label>
              {error && <p role="alert" className="text-sm text-red-700 md:col-span-2">{error}</p>}
              <button disabled={loading} className="rounded bg-[var(--maroon)] px-6 py-2.5 font-semibold text-white text-sm md:col-span-2 md:justify-self-start">{loading ? "Sending..." : "Send"}</button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
