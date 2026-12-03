import { desc } from "drizzle-orm";
import { connection } from "next/server";
import EnquiriesManager from "@/components/admin/EnquiriesManager";
import { db } from "@/db";
import { enquiries } from "@/db/schema";

export default async function AdminEnquiriesPage() {
  await connection();
  if (!db) throw new Error("Cannot load enquiries: DATABASE_URL is not configured.");
  const enquiryRows = await db.select().from(enquiries).orderBy(desc(enquiries.createdAt));
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[.18em] text-[var(--maroon)]">Store operations</p>
      <h1 className="mt-1 font-serif text-4xl font-bold text-[var(--maroon)]">Enquiries</h1>
      <p className="mb-6 mt-2 text-sm text-black/65">Review and track existing customer messages using the protected admin panel.</p>
      <EnquiriesManager initialEnquiries={enquiryRows} />
    </div>
  );
}
