"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createSupabaseServer } from "@/lib/supabase-server";

export async function checkSlug(slug: string) {
  try {
    const supabase = await createSupabaseServer();
    const { data, error } = await supabase.rpc("is_slug_available", { slug });

    if (error) {
      return { success: false, available: false, error: "Failed to validate slug" };
    }

    return { success: true, available: data as boolean };
  } catch (error) {
    console.error("[actions/business] checkSlug:", error);
    return { success: false, available: false, error: "An unexpected error occurred" };
  }
}

export async function createBusiness(formData: FormData) {
  const name = formData.get("name") as string;
  const slug = formData.get("slug") as string;
  const timezone = formData.get("timezone") as string;
  const logoFile = formData.get("logo") as File | null;

  if (!name || !slug || !timezone) {
    return { success: false, error: "Business name, URL slug, and timezone are required" };
  }

  const slugRegex = /^[a-z0-9-]+$/;
  if (!slugRegex.test(slug)) {
    return { success: false, error: "Slug can only contain lowercase letters, numbers, and hyphens" };
  }

  if (slug.length < 3) {
    return { success: false, error: "Slug must be at least 3 characters" };
  }

  try {
    const supabase = await createSupabaseServer();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { success: false, error: "You must be signed in to create a business" };
    }

    const { data: slugAvailable, error: slugError } = await supabase.rpc("is_slug_available", { slug });
    if (slugError) {
      console.error("[actions/business] slug check:", slugError);
      return { success: false, error: "Failed to validate slug. Please try again." };
    }

    if (!slugAvailable) {
      return { success: false, error: "This URL slug is already taken. Please choose another." };
    }

    console.log("[debug] createBusiness user.id:", user.id);

    const { data: business, error: businessError } = await supabase
      .from("businesses")
      .insert({
        owner_id: user.id,
        name,
        slug,
        timezone,
      })
      .select()
      .single();

    console.log("[debug] createBusiness insert result:", { business, businessError });

    if (businessError) {
      console.error("[actions/business] createBusiness insert:", businessError);

      if (businessError.code === "23505") {
        return { success: false, error: "This URL slug is already taken. Please choose another." };
      }

      return { success: false, error: "Failed to create business. Please try again." };
    }

    let logoUrl: string | null = null;

    if (logoFile && logoFile.size > 0) {
      const buffer = Buffer.from(await logoFile.arrayBuffer());

      const { error: uploadError } = await supabase.storage
        .from("business-logos")
        .upload(`${business.id}/logo.png`, buffer, {
          contentType: logoFile.type || "image/png",
          upsert: true,
        });

      if (!uploadError) {
        const { data: urlData } = supabase.storage
          .from("business-logos")
          .getPublicUrl(`${business.id}/logo.png`);

        logoUrl = urlData.publicUrl;
      } else {
        console.error("[actions/business] logo upload error:", uploadError);
      }
    }

    const { error: staffError } = await supabase.from("staff").insert({
      business_id: business.id,
      user_id: user.id,
      name: user.user_metadata?.full_name || name,
      email: user.email!,
      role: "owner",
    });

    if (staffError) {
      console.error("[actions/business] createStaff insert:", staffError);

      const { error: cleanupError } = await supabase
        .from("businesses")
        .delete()
        .eq("id", business.id);

      if (cleanupError) {
        console.error("[actions/business] cleanup orphaned business:", cleanupError);
      }

      return { success: false, error: "Failed to set up business owner. Please try again." };
    }

    if (logoUrl) {
      const { error: updateError } = await supabase
        .from("businesses")
        .update({ logo_url: logoUrl })
        .eq("id", business.id);

      if (updateError) {
        console.error("[actions/business] logo_url update:", updateError);
      }
    }

    revalidatePath("/", "layout");
  } catch (error) {
    console.error("[actions/business] createBusiness:", error);
    return { success: false, error: "An unexpected error occurred. Please try again." };
  }

  redirect("/dashboard");
}
