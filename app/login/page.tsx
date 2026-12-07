import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import LoginForm from "@/app/login/LoginForm";
import { auth } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Admin Login | MyMumbai Fashion & Designs",
  robots: { index: false, follow: false },
};

export default async function LoginPage() {
  if ((await auth())?.user?.email) redirect("/admin");

  return (
    <section className="login-page mx-auto grid min-h-[65vh] max-w-6xl items-center px-4 py-12 sm:px-6 lg:grid-cols-[1fr_.85fr] lg:gap-16 lg:py-16">
      <div className="mx-auto w-full max-w-lg">
        <Link href="/" className="text-sm font-medium text-[var(--maroon)] underline-offset-4 hover:underline">
          ← Return to MyMumbai
        </Link>
        <p className="mt-8 text-xs font-semibold uppercase tracking-[.2em] text-[var(--maroon)]">Store administration</p>
        <h1 className="mt-2 font-serif text-4xl font-bold text-[var(--maroon)] sm:text-5xl">Admin sign in</h1>
        <p className="mt-3 max-w-md text-sm leading-6 text-black/65">
          Sign in with the administrator account configured for this store to manage products and homepage content.
        </p>
        <div className="mt-8 rounded-lg border border-[var(--gold)]/45 bg-white p-5 shadow-sm sm:p-8">
          <LoginForm />
        </div>
      </div>
      <aside className="mt-10 hidden border-l border-[var(--gold)]/45 pl-10 lg:block">
        <p className="font-serif text-3xl leading-tight text-[var(--maroon)]">MyMumbai Fashion &amp; Designs</p>
        <p className="mt-4 max-w-sm text-sm leading-7 text-black/65">
          Manage the existing catalog and storefront from one protected workspace. Administrator sessions expire automatically for security.
        </p>
      </aside>
    </section>
  );
}
