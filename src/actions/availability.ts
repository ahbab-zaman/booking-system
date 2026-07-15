"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServer } from "@/lib/supabase-server";

type AvailabilitySlot = {
  day_of_week: number;
  start_time: string;
  end_time: string;
};

export async function saveAvailabilitySlots(staffId: string, slots: AvailabilitySlot[]) {
  try {
    const supabase = await createSupabaseServer();

    const { error: deleteError } = await supabase
      .from("availability")
      .delete()
      .eq("staff_id", staffId);

    if (deleteError) {
      console.error("[actions/availability] delete:", deleteError);
      return { success: false, error: "Failed to update availability" };
    }

    if (slots.length > 0) {
      const { error: insertError } = await supabase
        .from("availability")
        .insert(
          slots.map((slot) => ({
            staff_id: staffId,
            day_of_week: slot.day_of_week,
            start_time: slot.start_time,
            end_time: slot.end_time,
          })),
        );

      if (insertError) {
        console.error("[actions/availability] insert:", insertError);
        return { success: false, error: "Failed to save availability slots" };
      }
    }

    revalidatePath("/dashboard/availability");
    return { success: true };
  } catch (error) {
    console.error("[actions/availability] saveAvailabilitySlots:", error);
    return { success: false, error: "An unexpected error occurred" };
  }
}

export async function addTimeOff(
  staffId: string,
  dateStart: string,
  dateEnd: string,
  reason?: string,
) {
  try {
    const supabase = await createSupabaseServer();

    const { data, error } = await supabase
      .from("time_off")
      .insert({
        staff_id: staffId,
        date_start: dateStart,
        date_end: dateEnd,
        reason: reason || null,
      })
      .select()
      .single();

    if (error) {
      console.error("[actions/availability] addTimeOff:", error);
      return { success: false, error: "Failed to add time off" };
    }

    revalidatePath("/dashboard/availability");
    return { success: true, data };
  } catch (error) {
    console.error("[actions/availability] addTimeOff:", error);
    return { success: false, error: "An unexpected error occurred" };
  }
}

export async function removeTimeOff(id: string) {
  try {
    const supabase = await createSupabaseServer();

    const { error } = await supabase
      .from("time_off")
      .delete()
      .eq("id", id);

    if (error) {
      console.error("[actions/availability] removeTimeOff:", error);
      return { success: false, error: "Failed to remove time off" };
    }

    revalidatePath("/dashboard/availability");
    return { success: true };
  } catch (error) {
    console.error("[actions/availability] removeTimeOff:", error);
    return { success: false, error: "An unexpected error occurred" };
  }
}
