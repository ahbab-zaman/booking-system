import { createSupabaseServer } from "@/lib/supabase-server";
import { ServicesList } from "@/components/services/ServicesList";
import type { Service } from "@/types";

export default async function ServicesPage() {
  const supabase = await createSupabaseServer();

  const { data: services, error } = await supabase
    .from("services")
    .select("*")
    .order("created_at", { ascending: true });

  if (error) {
    console.error("[services/page]", error);
    return (
      <div className="flex flex-col gap-6">
        <h1 className="text-xl font-semibold text-text-primary">Services</h1>
        <p className="text-sm text-error">Failed to load services.</p>
      </div>
    );
  }

  return <ServicesList initialServices={(services ?? []) as Service[]} />;
}
