"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createSupabaseServer } from "@/lib/supabase-server";

export async function signUp(formData: FormData) {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  if (!email || !password) {
    return { success: false, error: "Email and password are required" };
  }

  if (password.length < 6) {
    return { success: false, error: "Password must be at least 6 characters" };
  }

  try {
    const supabase = await createSupabaseServer();

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/callback`,
      },
    });

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error) {
    console.error("[actions/auth]", error);
    return { success: false, error: "An unexpected error occurred" };
  }
}

export async function signIn(formData: FormData) {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  if (!email || !password) {
    return { success: false, error: "Email and password are required" };
  }

  try {
    const supabase = await createSupabaseServer();

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return { success: false, error: error.message };
    }
  } catch (error) {
    console.error("[actions/auth]", error);
    return { success: false, error: "An unexpected error occurred" };
  }

  revalidatePath("/", "layout");
  redirect("/");
}

export async function signOut() {
  try {
    const supabase = await createSupabaseServer();
    const { error } = await supabase.auth.signOut();
    if (error) {
      return { success: false, error: error.message };
    }
  } catch (error) {
    console.error("[actions/auth]", error);
    return { success: false, error: "An unexpected error occurred" };
  }

  revalidatePath("/", "layout");
  redirect("/login");
}
