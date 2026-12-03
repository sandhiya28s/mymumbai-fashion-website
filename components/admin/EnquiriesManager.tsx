"use client";

import { useMemo, useState } from "react";

type Enquiry = {
  id: string;
  name: string;
  phone: string;
  email: string;
  subject: string;
  message: string;
  status: string;
  createdAt: string | Date;
};

const enquiryStatuses = ["new", "contacted", "resolved"] as const;

export default function EnquiriesManager({ initialEnquiries }: { initialEnquiries: Enquiry[] }) {
  const [enquiries, setEnquiries] = useState(initialEnquiries);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [busyIds, setBusyIds] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const filtered = useMemo(() => enquiries.filter((enquiry) => {
    const query = search.trim().toLowerCase();
    const matchesText = !query || `${enquiry.name} ${enquiry.email} ${enquiry.phone} ${enquiry.subject}`.toLowerCase().includes(query);
    return matchesText && (statusFilter === "all" || enquiry.status === statusFilter);
  }), [enquiries, search, statusFilter]);

  async function updateStatus(enquiry: Enquiry, status: string) {
    setBusyIds((current) => [...current, enquiry.id]);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/enquiries", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: enquiry.id, status }),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => null) as { error?: string } | null;
        throw new Error(body?.error ?? `Enquiry update failed (${response.status}).`);
      }
      setEnquiries((current) => current.map((item) => item.id === enquiry.id ? { ...item, status } : item));
      setNotice("Enquiry status updated.");
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Enquiry status could not be updated.");
    } finally {
      setBusyIds((current) => current.filter((id) => id !== enquiry.id));
    }
  }

  return (
    <section className="grid gap-4 rounded border border-[var(--gold)]/40 bg-white p-4 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h2 className="font-serif text-2xl font-bold text-[var(--maroon)]">Customer enquiries</h2><p className="mt-1 text-sm text-black/60">{enquiries.length} existing enquiries</p></div>
        <div className="grid w-full gap-2 sm:w-auto sm:grid-cols-2">
          <label className="grid gap-1 text-xs font-medium">Search
            <input value={search} onChange={(event) => setSearch(event.target.value)} className="min-h-10 rounded border border-black/15 px-3 text-sm" placeholder="Name, email or subject" />
          </label>
          <label className="grid gap-1 text-xs font-medium">Status
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="min-h-10 rounded border border-black/15 bg-white px-3 text-sm">
              <option value="all">All statuses</option>
              {enquiryStatuses.map((status) => <option key={status} value={status}>{status}</option>)}
            </select>
          </label>
        </div>
      </div>
      {error && <p role="alert" className="rounded bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {notice && <p role="status" className="rounded bg-green-50 p-3 text-sm text-green-900">{notice}</p>}
      <div className="grid gap-3">
        {filtered.map((enquiry) => (
          <article key={enquiry.id} className="grid gap-3 rounded border border-black/10 p-4 sm:grid-cols-[minmax(0,1fr)_auto]">
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h3 className="font-semibold">{enquiry.subject || "General enquiry"}</h3>
                <span className="text-xs text-black/55">{new Date(enquiry.createdAt).toLocaleString()}</span>
              </div>
              <p className="mt-1 text-sm text-black/70">{enquiry.name} · {enquiry.phone} · <a href={`mailto:${enquiry.email}`} className="text-[var(--maroon)] underline">{enquiry.email}</a></p>
              <p className="mt-3 whitespace-pre-line text-sm leading-6">{enquiry.message}</p>
            </div>
            <label className="grid content-start gap-1 text-xs font-medium">Status
              <select aria-label={`Enquiry ${enquiry.id} status`} disabled={busyIds.includes(enquiry.id)} value={enquiry.status} onChange={(event) => void updateStatus(enquiry, event.target.value)} className="min-h-10 rounded border border-black/15 bg-white px-2 text-sm disabled:opacity-50">
                {!enquiryStatuses.includes(enquiry.status as (typeof enquiryStatuses)[number]) && <option value={enquiry.status}>{enquiry.status}</option>}
                {enquiryStatuses.map((status) => <option key={status} value={status}>{status}</option>)}
              </select>
            </label>
          </article>
        ))}
        {!filtered.length && <p className="rounded bg-[var(--ivory)] p-6 text-center text-sm text-black/60">No enquiries match the current filters.</p>}
      </div>
    </section>
  );
}
