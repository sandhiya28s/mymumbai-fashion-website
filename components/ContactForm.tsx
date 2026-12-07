
"use client";

import { useState } from "react";
import { MapPin, Phone, Mail, Clock, ArrowUpRight } from "lucide-react";
import PhoneField from "@/components/PhoneField";

export default function ContactForm({
  eyebrow = "WE'D LOVE TO HEAR FROM YOU",
  title = "Let's connect",
  description = "Have a question about our collections or services? Send us a message.",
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

    if (!formElement.reportValidity()) return;

    const form = new FormData(formElement);

    const name = String(form.get("name") ?? "").trim();
    const email = String(form.get("email") ?? "").trim();
    const subject = String(form.get("subject") ?? "").trim();
    const message = String(form.get("message") ?? "").trim();
    const phone = String(form.get("phone") ?? "").trim();
    const countryCode = String(form.get("countryCode") ?? "").trim();

    // Name validation
    if (!/^[A-Za-z]+(?:[ '-][A-Za-z]+)*$/.test(name)) {
      setError("Please enter a valid name using letters only.");
      return;
    }

    // Email validation
    if (!/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    // Phone validation (basic digit check; country code is handled separately)
    const phoneDigits = phone.replace(/\D/g, "");
    if (!/^\+?[\d\s()-]+$/.test(phone) || phoneDigits.length < 7 || phoneDigits.length > 15) {
      setError("Please enter a valid phone number.");
      return;
    }

    // Subject validation
    if (subject && !/^[A-Za-z0-9 .,!?'"()&/-]+$/.test(subject)) {
      setError("Please enter a valid subject.");
      return;
    }

    // Message validation
    if (message.length > 0 && message.length < 5) {
      setError("Please enter a message with at least 5 characters.");
      return;
    }

    const body = Object.fromEntries(form.entries());

    body.name = name;
    body.email = email;
    body.subject = subject;
    body.message = message;
    body.phone = `${countryCode} ${phone}`.trim();
    delete body.countryCode;

    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        setError("Your message could not be sent. Please try again.");
        return;
      }

      setSent(true);
      formElement.reset();
    } catch (requestError) {
      console.error("Failed to submit contact form", requestError);
      setError("Your message could not be sent. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section id="contact" className="home-contact-section">
      <div className="home-contact-inner">

        {/* LEFT: CONTACT INFORMATION */}
        <div className="home-contact-info">
          <p className="home-contact-eyebrow">{eyebrow}</p>

          <h2>{title}</h2>

          <p className="home-contact-description">{description}</p>

          <div className="home-contact-details">

            <a href="tel:0125610701" className="home-contact-detail">
              <span className="home-contact-icon">
                <Phone size={18} />
              </span>
              <span>
                <small>Call us</small>
                <strong>012 561 0701</strong>
              </span>
            </a>

            <a
              href="https://www.google.com/maps/search/?api=1&query=No+9%2C+Avenue+3%2C+Ampang+Avenue%2C+68000+Ampang%2C+Selangor"
              target="_blank"
              rel="noopener noreferrer"
              className="home-contact-detail"
            >
              <span className="home-contact-icon">
                <MapPin size={18} />
              </span>
              <span>
                <small>Visit our showroom</small>
                <strong>
                  No 9, Avenue 3, Ampang Avenue, 68000 Ampang, Selangor
                </strong>
                <small>View on Google Maps ↗</small>
              </span>
            </a>

            <a
              href="mailto:mymumbaifd@gmail.com"
              className="home-contact-detail"
            >
              <span className="home-contact-icon">
                <Mail size={18} />
              </span>
              <span>
                <small>Email us</small>
                <strong>mymumbaifd@gmail.com</strong>
              </span>
            </a>

            <div className="home-contact-detail">
              <span className="home-contact-icon">
                <Clock size={18} />
              </span>
              <span>
                <small>Our showroom</small>
                <strong>Visit us in Ampang</strong>
              </span>
            </div>

          </div>
        </div>

        {/* RIGHT: ENQUIRY FORM */}
        <div className="home-contact-form-wrap">
          <div className="home-contact-form-heading">
            <h3>Send an enquiry</h3>
            <p>Fill in your details and our team will get back to you.</p>
          </div>

          {sent ? (
            <p className="home-contact-success" role="status">
              Thank you! Your enquiry has been sent successfully.
            </p>
          ) : (
            <form
              onSubmit={submit}
              className="home-contact-form"
            >
              {/* Spam protection */}
              <input
                name="website"
                tabIndex={-1}
                autoComplete="off"
                className="hidden"
                aria-hidden="true"
              />

              {/* NAME */}
              <label>
                Your name *
                <input
                  required
                  name="name"
                  type="text"
                  autoComplete="name"
                  minLength={2}
                  maxLength={60}
                  pattern="[A-Za-z]+([ '-][A-Za-z]+)*"
                  title="Enter a name using letters, spaces, apostrophes or hyphens only."
                  onInput={(event) => {
                    const input = event.currentTarget;
                    input.value = input.value.replace(/[^A-Za-z '\-]/g, "");
                  }}
                  placeholder="Enter your name"
                />
              </label>

              {/* EMAIL */}
              <label>
                Email address *
                <input
                  required
                  name="email"
                  type="email"
                  autoComplete="email"
                  maxLength={254}
                  pattern="[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}"
                  title="Please enter a valid email address."
                  placeholder="Enter your email"
                />
              </label>

              {/* PHONE */}
              <PhoneField />

              {/* SUBJECT */}
              <label className="home-contact-full">
                Subject
                <input
                  name="subject"
                  type="text"
                  maxLength={100}
                  pattern="[A-Za-z0-9 .,!?&'()/\-]*"
                  title="Please use normal letters, numbers and punctuation."
                  placeholder="What is your enquiry about?"
                />
              </label>

              {/* MESSAGE */}
              <label className="home-contact-full">
                Your message
                <textarea
                  name="message"
                  rows={3}
                  minLength={5}
                  maxLength={1000}
                  placeholder="Write your message here..."
                />
              </label>

              {error && (
                <p
                  role="alert"
                  className="home-contact-error home-contact-full"
                >
                  {error}
                </p>
              )}

              {/* SUBMIT */}
              <button
                type="submit"
                disabled={loading}
                className="home-contact-submit home-contact-full"
              >
                {loading ? "Sending..." : "Send your enquiry"}
                {!loading && <ArrowUpRight size={17} />}
              </button>

            </form>
          )}
        </div>
      </div>
    </section>
  );
}
