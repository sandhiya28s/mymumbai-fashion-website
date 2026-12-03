import { desc } from "drizzle-orm";
import { connection } from "next/server";
import OrdersManager from "@/components/admin/OrdersManager";
import { db } from "@/db";
import { orders } from "@/db/schema";

export default async function AdminOrdersPage() {
  await connection();
  if (!db) throw new Error("Cannot load orders: DATABASE_URL is not configured.");
  const orderRows = await db.select().from(orders).orderBy(desc(orders.createdAt));
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[.18em] text-[var(--maroon)]">Store operations</p>
      <h1 className="mt-1 font-serif text-4xl font-bold text-[var(--maroon)]">Orders</h1>
      <p className="mb-6 mt-2 text-sm text-black/65">Review existing order records and update their status. Customer details are shown only inside the protected admin area.</p>
      <OrdersManager initialOrders={orderRows} />
    </div>
  );
}
