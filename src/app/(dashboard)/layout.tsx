import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServer } from "@/lib/supabase-server";

const NAV_ITEMS = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "Services", href: "/dashboard/services" },
  { label: "Availability", href: "/dashboard/availability" },
];

export default async function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const supabase = await createSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="flex h-16 w-full items-center gap-6 border-b border-border bg-surface px-6">
        <span className="text-lg font-bold text-text-darkest">SlotFlow</span>
        <nav className="flex items-center gap-1">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-md px-3 py-1.5 text-sm font-medium text-text-dark transition-colors hover:bg-surface-secondary"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="flex-1 px-8 py-8">{children}</main>
    </div>
  );
}
