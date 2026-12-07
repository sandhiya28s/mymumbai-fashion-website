
"use client";

import { usePathname } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";

type Props = {
  children: React.ReactNode;
  userEmail: string;
  signOut: React.ReactNode;
};

export default function AdminLayoutContent({
  children,
  userEmail,
  signOut,
}: Props) {
  const pathname = usePathname();

  const isProductEditPage =
    /^\/admin\/products\/[^/]+\/edit\/?$/.test(pathname);

  if (isProductEditPage) {
    return <>{children}</>;
  }

  return (
    <AdminShell userEmail={userEmail} signOut={signOut}>
      {children}
    </AdminShell>
  );
}
