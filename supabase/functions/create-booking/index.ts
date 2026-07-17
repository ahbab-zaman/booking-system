import { z } from "npm:zod@3";
import { supabaseAdmin } from "../_shared/supabase-admin.ts";
import { corsHeaders } from "../_shared/cors.ts";
import { sendEmail, logNotification } from "../_shared/email.ts";
import {
  customerConfirmationEmail,
  staffNotificationEmail,
} from "../_shared/templates.ts";

const createBookingSchema = z.object({
  business_id: z.string().uuid(),
  staff_id: z.string().uuid(),
  service_id: z.string().uuid(),
  customer_name: z.string().min(1, "Name is required"),
  customer_email: z.string().email("Valid email is required"),
  customer_phone: z.string().optional(),
  start_time: z.string().datetime(),
  app_url: z.string().url().optional(),
});

function generateCancelToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(
      JSON.stringify({ success: false, error: "Method not allowed" }),
      {
        status: 405,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }

  try {
    const body = await req.json();
    const parsed = createBookingSchema.safeParse(body);

    if (!parsed.success) {
      return new Response(
        JSON.stringify({ success: false, error: "Invalid request data" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    const {
      business_id,
      staff_id,
      service_id,
      customer_name,
      customer_email,
      customer_phone,
      start_time,
      app_url,
    } = parsed.data;

    const { data: service, error: serviceError } = await supabaseAdmin
      .from("services")
      .select("duration_minutes, business_id, name")
      .eq("id", service_id)
      .eq("business_id", business_id)
      .single();

    if (serviceError || !service) {
      return new Response(
        JSON.stringify({ success: false, error: "Service not found" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    const startDate = new Date(start_time);
    const durationMinutes = service.duration_minutes;
    const endTime = new Date(
      startDate.getTime() + durationMinutes * 60 * 1000,
    ).toISOString();
    const slotDate = startDate.toISOString().slice(0, 10);

    const { data: availableSlots, error: slotsError } = await supabaseAdmin
      .rpc("get_available_slots", {
        p_staff_id: staff_id,
        p_service_id: service_id,
        p_date: slotDate,
      });

    if (slotsError) {
      console.error("[create-booking] slot validation error", slotsError);
      return new Response(
        JSON.stringify({
          success: false,
          error: "Could not verify slot availability",
        }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    const startTimeMs = startDate.getTime();
    const slotStillAvailable = (availableSlots as { start_time: string }[] ??
      []).some(
      (s) => new Date(s.start_time).getTime() === startTimeMs,
    );

    if (!slotStillAvailable) {
      return new Response(
        JSON.stringify({
          success: false,
          error: "This time slot is no longer available",
        }),
        {
          status: 409,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    const cancelToken = generateCancelToken();

    const { data: booking, error: insertError } = await supabaseAdmin
      .from("bookings")
      .insert({
        business_id,
        staff_id,
        service_id,
        customer_name,
        customer_email,
        customer_phone: customer_phone || null,
        start_time,
        end_time: endTime,
        status: "confirmed",
        cancel_token: cancelToken,
      })
      .select("id, cancel_token")
      .single();

    if (insertError) {
      if (insertError.code === "23505") {
        return new Response(
          JSON.stringify({
            success: false,
            error: "This time slot was just taken. Please choose another.",
          }),
          {
            status: 409,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          },
        );
      }

      console.error("[create-booking] insert error", insertError);
      return new Response(
        JSON.stringify({
          success: false,
          error: "Something went wrong. Please try again.",
        }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    const origin = app_url ||
      Deno.env.get("APP_URL") ||
      "http://localhost:3000";

    const [businessResult, staffResult] = await Promise.all([
      supabaseAdmin
        .from("businesses")
        .select("name, timezone")
        .eq("id", business_id)
        .single(),
      supabaseAdmin
        .from("staff")
        .select("name, email")
        .eq("id", staff_id)
        .single(),
    ]);

    const business = businessResult.data;
    const staff = staffResult.data;

    if (business && staff) {
      const cancelUrl = `${origin}/booking/${cancelToken}/cancel`;
      const dashboardUrl = `${origin}/dashboard`;

      const customerEmail = customerConfirmationEmail({
        customerName: customer_name,
        businessName: business.name,
        serviceName: service.name,
        staffName: staff.name,
        startTime: start_time,
        timezone: business.timezone,
        cancelUrl,
      });

      const customerResult = await sendEmail({
        to: customer_email,
        subject: customerEmail.subject,
        html: customerEmail.html,
      });

      await logNotification({
        booking_id: booking.id,
        type: "booking_confirmed",
        status: customerResult.success ? "sent" : "failed",
        error_message: customerResult.error,
      });

      const staffResultEmail = staffNotificationEmail({
        staffName: staff.name,
        customerName: customer_name,
        customerEmail: customer_email,
        customerPhone: customer_phone || null,
        serviceName: service.name,
        startTime: start_time,
        timezone: business.timezone,
        dashboardUrl,
      });

      const staffSendResult = await sendEmail({
        to: staff.email,
        subject: staffResultEmail.subject,
        html: staffResultEmail.html,
      });

      await logNotification({
        booking_id: booking.id,
        type: "booking_confirmed",
        status: staffSendResult.success ? "sent" : "failed",
        error_message: staffSendResult.error,
      });
    }

    return new Response(
      JSON.stringify({
        success: true,
        booking_id: booking.id,
        cancel_token: booking.cancel_token,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  } catch (error) {
    console.error("[create-booking] unexpected error", error);
    return new Response(
      JSON.stringify({
        success: false,
        error: "Something went wrong. Please try again.",
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }
});
