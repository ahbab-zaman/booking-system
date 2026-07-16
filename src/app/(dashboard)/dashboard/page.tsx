import { createSupabaseServer } from "@/lib/supabase-server";

export default async function DashboardPage() {
  const supabase = await createSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: staffRows } = await supabase
    .from("staff")
    .select("business_id")
    .eq("user_id", user?.id);

  let name = "Your business";
  let timezone = "Not set";

  if (staffRows?.length) {
    const businessId = staffRows[0].business_id;
    const { data: business } = await supabase
      .from("businesses")
      .select("name, timezone")
      .eq("id", businessId)
      .single();

    if (business) {
      name = business.name;
      timezone = business.timezone;
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-text-primary">Dashboard</h1>
        <p className="mt-1 text-sm text-text-secondary">
          Welcome back, {user?.email}
        </p>
      </div>

      <div className="rounded-xl border border-border bg-surface p-6 shadow-sm">
        <h2 className="text-base font-semibold text-text-primary">{name}</h2>
        <p className="mt-1 text-sm text-text-secondary">Timezone: {timezone}</p>
      </div>
    </div>
  );
}
