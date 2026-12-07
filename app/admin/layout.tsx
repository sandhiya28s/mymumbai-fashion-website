
import { redirect } from "next/navigation";
import { logoutAdmin } from "@/app/admin/actions";
import AdminLayoutContent from "@/components/admin/AdminLayoutContent";
import { auth } from "@/lib/auth";

export default async function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  return (
    <AdminLayoutContent
      userEmail={session.user.email ?? "administrator"}
      signOut={
        <form action={logoutAdmin}>
          <button
            type="submit"
            className="inline-flex min-h-10 items-center text-sm font-semibold text-[var(--maroon)] underline-offset-4 hover:underline"
          >
            Sign out
          </button>
        </form>
      }
    >
      {children}
    </AdminLayoutContent>
  );
}
