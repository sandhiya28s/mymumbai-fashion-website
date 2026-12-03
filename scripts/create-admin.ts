import { hash } from "bcryptjs";
import { config } from "dotenv";
import { sql } from "drizzle-orm";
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
  const database = drizzle(neon(databaseUrl));
  const [existingAdmin] = await database.select({ id: admins.id })
    .from(admins)
    .where(sql`lower(${admins.email}) = ${email}`)
    .limit(1);

  if (existingAdmin) {
    console.log("An administrator account already exists for ADMIN_EMAIL; no records were changed.");
    return;
  }

  if (password.length < 12 || Buffer.byteLength(password, "utf8") > 72) {
    throw new Error("For a new account, ADMIN_PASSWORD must be at least 12 characters and no more than 72 UTF-8 bytes.");
  }

  const passwordHash = await hash(password, 12);
  const [created] = await database.insert(admins)
    .values({ email, passwordHash })
    .onConflictDoNothing({ target: admins.email })
    .returning({ id: admins.id });

  if (!created) throw new Error("An administrator account was created concurrently; no records were changed.");
  console.log("Initial administrator account created with a bcrypt password hash.");
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Administrator setup failed.");
  process.exitCode = 1;
});
