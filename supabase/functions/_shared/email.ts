import { supabaseAdmin } from "./supabase-admin.ts";
import { corsHeaders } from "./cors.ts";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY") ?? "";

type SendEmailParams = {
  to: string;
  subject: string;
  html: string;
};

export async function sendEmail(
  { to, subject, html }: SendEmailParams,
): Promise<{ success: boolean; error?: string }> {
  if (!RESEND_API_KEY) {
    console.warn("[email] RESEND_API_KEY not set — skipping email");
    return { success: false, error: "RESEND_API_KEY not configured" };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "SlotFlow <bookings@slotflow.app>",
        to: [to],
        subject,
        html,
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      console.error("[email] send failed", res.status, body);
      return { success: false, error: `Resend API error: ${res.status}` };
    }

    return { success: true };
  } catch (error) {
    console.error("[email] unexpected error", error);
    return { success: false, error: String(error) };
  }
}

type LogNotificationParams = {
  booking_id: string;
  type: string;
  status: "sent" | "failed";
  error_message?: string;
};

export async function logNotification(
  { booking_id, type, status, error_message }: LogNotificationParams,
): Promise<void> {
  try {
    await supabaseAdmin.from("notification_log").insert({
      booking_id,
      type,
      status,
      sent_at: status === "sent" ? new Date().toISOString() : null,
      error_message: error_message ?? null,
    });
  } catch (error) {
    console.error("[email] failed to log notification", error);
  }
}
