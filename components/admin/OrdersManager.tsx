"use client";

import { useMemo, useState } from "react";

type Order = {
  id: string;
  customerName: string;
  phone: string;
  email: string;
  address: string;
  items: unknown;
  total: string;
  status: string;
  createdAt: string | Date;
};

const orderStatuses = ["pending", "processing", "paid", "shipped", "completed", "cancelled", "refunded"] as const;

export default function OrdersManager({ initialOrders }: { initialOrders: Order[] }) {
  const [orders, setOrders] = useState(initialOrders);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [busyIds, setBusyIds] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const filtered = useMemo(() => orders.filter((order) => {
    const query = search.trim().toLowerCase();
    const matchesText = !query || `${order.customerName} ${order.email} ${order.phone} ${order.id}`.toLowerCase().includes(query);
    return matchesText && (statusFilter === "all" || order.status === statusFilter);
  }), [orders, search, statusFilter]);

  async function updateStatus(order: Order, status: string) {
    setBusyIds((current) => [...current, order.id]);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/orders", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: order.id, status }),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => null) as { error?: string } | null;
        throw new Error(body?.error ?? `Order update failed (${response.status}).`);
      }
      setOrders((current) => current.map((item) => item.id === order.id ? { ...item, status } : item));
      setNotice(`Order ${order.id.slice(0, 8)} status updated.`);
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Order status could not be updated.");
    } finally {
      setBusyIds((current) => current.filter((id) => id !== order.id));
    }
  }

  return (
    <section className="grid gap-4 rounded border border-[var(--gold)]/40 bg-white p-4 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h2 className="font-serif text-2xl font-bold text-[var(--maroon)]">Order records</h2><p className="mt-1 text-sm text-black/60">{orders.length} existing orders</p></div>
        <div className="grid w-full gap-2 sm:w-auto sm:grid-cols-2">
          <label className="grid gap-1 text-xs font-medium">Search
            <input value={search} onChange={(event) => setSearch(event.target.value)} className="min-h-10 rounded border border-black/15 px-3 text-sm" placeholder="Customer, email or order ID" />
          </label>
          <label className="grid gap-1 text-xs font-medium">Status
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="min-h-10 rounded border border-black/15 bg-white px-3 text-sm">
              <option value="all">All statuses</option>
              {orderStatuses.map((status) => <option key={status} value={status}>{status}</option>)}
            </select>
          </label>
        </div>
      </div>
      {error && <p role="alert" className="rounded bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {notice && <p role="status" className="rounded bg-green-50 p-3 text-sm text-green-900">{notice}</p>}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] border-collapse text-left text-sm">
          <thead><tr className="border-b border-black/10 text-xs uppercase text-black/55"><th className="py-3 pr-3">Order</th><th className="py-3 pr-3">Customer</th><th className="py-3 pr-3">Items</th><th className="py-3 pr-3">Total</th><th className="py-3">Status</th></tr></thead>
          <tbody>
            {filtered.map((order) => (
              <tr key={order.id} className="border-b border-black/5 align-top">
                <td className="py-3 pr-3"><span className="block font-medium">{order.id.slice(0, 8)}</span><span className="text-xs text-black/55">{new Date(order.createdAt).toLocaleDateString()}</span></td>
                <td className="py-3 pr-3"><span className="block font-medium">{order.customerName}</span><a href={`mailto:${order.email}`} className="text-xs text-[var(--maroon)] underline">{order.email}</a><span className="block text-xs text-black/55">{order.phone}</span></td>
                <td className="max-w-64 py-3 pr-3"><details><summary className="cursor-pointer text-[var(--maroon)]">View items</summary><pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap text-xs">{JSON.stringify(order.items, null, 2)}</pre><p className="mt-2 text-xs text-black/55">{order.address}</p></details></td>
                <td className="py-3 pr-3">RM {order.total}</td>
                <td className="py-3">
                  <select aria-label={`Order ${order.id} status`} disabled={busyIds.includes(order.id)} value={order.status} onChange={(event) => void updateStatus(order, event.target.value)} className="min-h-10 rounded border border-black/15 bg-white px-2 text-sm disabled:opacity-50">
                    {!orderStatuses.includes(order.status as (typeof orderStatuses)[number]) && <option value={order.status}>{order.status}</option>}
                    {orderStatuses.map((status) => <option key={status} value={status}>{status}</option>)}
                  </select>
                </td>
              </tr>
            ))}
            {!filtered.length && <tr><td colSpan={5} className="py-8 text-center text-sm text-black/60">No orders match the current filters.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}
