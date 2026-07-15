import { redirect } from "next/navigation";
import { createSupabaseServer } from "@/lib/supabase-server";

export default async function Home() {
  const supabase = await createSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    const { data: business } = await supabase
      .from("businesses")
      .select("id")
      .eq("owner_id", user.id)
      .maybeSingle();

    if (business) {
      redirect("/dashboard");
    }

    redirect("/onboarding");
  }

  return (
    <div className="flex flex-col flex-1 items-center justify-center">
      <main className="flex flex-1 w-full max-w-3xl flex-col items-center justify-center py-32 px-16">
        <h1 className="text-4xl font-semibold tracking-tight">SlotFlow</h1>
        <p className="mt-4 text-lg text-text-muted">
          Multi-tenant booking and scheduling platform.
        </p>
        <div className="mt-8 flex gap-4">
          <a
            href="/login"
            className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground"
          >
            Sign In
          </a>
          <a
            href="/signup"
            className="rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium text-text-primary"
          >
            Get Started
          </a>
        </div>
      </main>
    </div>
  );
}
