import { hash } from "bcryptjs";
import { config } from "dotenv";
import { eq, sql } from "drizzle-orm";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { admins } from "../db/schema";

config({ path: ".env.local" });

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  const rawEmail = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  if (!databaseUrl) throw new Error("DATABASE_URL is required in .env.local.");
  if (!rawEmail || !password) throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD in .env.local.");

  const email = rawEmail.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("ADMIN_EMAIL must be a valid email address.");
  }
  if (password.length < 12 || Buffer.byteLength(password, "utf8") > 72) {
    throw new Error("ADMIN_PASSWORD must be at least 12 characters and no more than 72 UTF-8 bytes.");
  }

  const database = drizzle(neon(databaseUrl));
  const [admin] = await database.select({ id: admins.id }).from(admins)
    .where(sql`lower(${admins.email}) = ${email}`)
    .limit(1);
  if (!admin) throw new Error("No administrator exists for ADMIN_EMAIL. Run npm run admin:create first.");

  await database.update(admins)
    .set({ passwordHash: await hash(password, 12) })
    .where(eq(admins.id, admin.id));
  console.log("Administrator password updated with a bcrypt hash.");
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Administrator password update failed.");
  process.exitCode = 1;
});
