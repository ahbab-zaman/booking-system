import { createSupabaseServer } from "@/lib/supabase-server";
import { AvailabilityForm } from "@/components/availability/AvailabilityForm";
import type { Availability, TimeOff } from "@/types";

export default async function AvailabilityPage() {
  const supabase = await createSupabaseServer();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="flex flex-col gap-6">
        <h1 className="text-xl font-semibold text-text-primary">Availability</h1>
        <p className="text-sm text-error">You must be signed in.</p>
      </div>
    );
  }

  const { data: staffRows } = await supabase
    .from("staff")
    .select("id, business_id")
    .eq("user_id", user.id);

  if (!staffRows?.length) {
    return (
      <div className="flex flex-col gap-6">
        <h1 className="text-xl font-semibold text-text-primary">Availability</h1>
        <p className="text-sm text-text-muted">No staff record found. Set up your business first.</p>
      </div>
    );
  }

  const staffRecord = staffRows[0];

  const { data: business } = await supabase
    .from("businesses")
    .select("timezone")
    .eq("id", staffRecord.business_id)
    .single();

  const timezone = business?.timezone ?? "UTC";

  const { data: availabilitySlots } = await supabase
    .from("availability")
    .select("*")
    .eq("staff_id", staffRecord.id)
    .order("day_of_week", { ascending: true })
    .order("start_time", { ascending: true });

  const { data: timeOffBlocks } = await supabase
    .from("time_off")
    .select("*")
    .eq("staff_id", staffRecord.id)
    .order("date_start", { ascending: true });

  return (
    <AvailabilityForm
      staffId={staffRecord.id}
      timezone={timezone}
      initialAvailability={(availabilitySlots ?? []) as Availability[]}
      initialTimeOff={(timeOffBlocks ?? []) as TimeOff[]}
    />
  );
}
