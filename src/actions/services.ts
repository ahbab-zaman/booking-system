"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServer } from "@/lib/supabase-server";

type ServiceFormData = {
  name: string;
  duration_minutes: number;
  price: number;
};

export async function createService(input: ServiceFormData) {
  try {
    const supabase = await createSupabaseServer();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { success: false, error: "You must be signed in" };
    }

    const { data: staffRows, error: staffError } = await supabase
      .from("staff")
      .select("business_id")
      .eq("user_id", user.id);

    if (staffError || !staffRows?.length) {
      return { success: false, error: "No business found for this user" };
    }

    const businessId = staffRows[0].business_id;

    const { data, error } = await supabase
      .from("services")
      .insert({
        business_id: businessId,
        name: input.name,
        duration_minutes: input.duration_minutes,
        price: input.price,
      })
      .select()
      .single();

    if (error) {
      console.error("[actions/services] createService:", error);
      return { success: false, error: "Failed to create service" };
    }

    revalidatePath("/dashboard/services");
    return { success: true, data };
  } catch (error) {
    console.error("[actions/services] createService:", error);
    return { success: false, error: "An unexpected error occurred" };
  }
}

export async function updateService(id: string, input: Partial<ServiceFormData & { active: boolean }>) {
  try {
    const supabase = await createSupabaseServer();

    const { error } = await supabase
      .from("services")
      .update(input)
      .eq("id", id);

    if (error) {
      console.error("[actions/services] updateService:", error);
      return { success: false, error: "Failed to update service" };
    }

    revalidatePath("/dashboard/services");
    return { success: true };
  } catch (error) {
    console.error("[actions/services] updateService:", error);
    return { success: false, error: "An unexpected error occurred" };
  }
}

export async function deleteService(id: string) {
  try {
    const supabase = await createSupabaseServer();

    const { error } = await supabase
      .from("services")
      .delete()
      .eq("id", id);

    if (error) {
      console.error("[actions/services] deleteService:", error);
      return { success: false, error: "Failed to delete service" };
    }

    revalidatePath("/dashboard/services");
    return { success: true };
  } catch (error) {
    console.error("[actions/services] deleteService:", error);
    return { success: false, error: "An unexpected error occurred" };
  }
}
