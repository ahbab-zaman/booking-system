import { redirect } from "next/navigation";
import { createSupabaseServer } from "@/lib/supabase-server";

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
      <header className="flex h-16 w-full items-center border-b border-border bg-surface px-6">
        <span className="text-lg font-bold text-text-darkest">SlotFlow</span>
      </header>
      <main className="flex-1 px-8 py-8">{children}</main>
    </div>
  );
}
