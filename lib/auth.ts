import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { compare } from "bcryptjs";
import { db } from "@/db";
import { admins } from "@/db/schema";
import { sql } from "drizzle-orm";

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: {
    strategy: "jwt",
    maxAge: 60 * 60 * 8,
  },
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!db || typeof credentials?.email !== "string" || typeof credentials.password !== "string") {
          return null;
        }

        const email = credentials.email.trim().toLowerCase();
        const password = credentials.password;
        if (!email || !password || password.length > 256) return null;

        const admin = await db.query.admins.findFirst({
          where: sql`lower(${admins.email}) = ${email}`,
        });
        if (!admin || !(await compare(password, admin.passwordHash))) return null;

        return { id: admin.id, email: admin.email };
      },
    }),
  ],
  pages: { signIn: "/login" },
  callbacks: {
    authorized({ auth }) {
      return Boolean(auth?.user?.email);
    },
  },
});
