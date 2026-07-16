export type Business = {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  description: string | null;
  timezone: string;
  branding_color: string | null;
  subscription_status: "none" | "active" | "past_due" | "canceled";
  plan_tier: "free" | "pro";
  created_at: string;
};

export type Staff = {
  id: string;
  business_id: string;
  user_id: string | null;
  name: string;
  email: string;
  role: "owner" | "staff";
  invite_status: "pending" | "accepted";
  invite_token: string | null;
  invite_expires_at: string | null;
  created_at: string;
};

export type Service = {
  id: string;
  business_id: string;
  name: string;
  duration_minutes: number;
  price: number;
  active: boolean;
  created_at: string;
};

export type ServiceStaff = {
  id: string;
  service_id: string;
  staff_id: string;
};

export type Availability = {
  id: string;
  staff_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
};

export type TimeOff = {
  id: string;
  staff_id: string;
  date_start: string;
  date_end: string;
  reason: string | null;
};

export type Booking = {
  id: string;
  business_id: string;
  staff_id: string;
  service_id: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string | null;
  start_time: string;
  end_time: string;
  status: "confirmed" | "cancelled" | "completed" | "no_show";
  cancel_token: string;
  reminder_sent_at: string | null;
  created_at: string;
};

export type GetAvailableSlotsInput = {
  staff_id: string;
  service_id: string;
  date: string;
};

export type GetAvailableSlotsResult = {
  start_time: string;
};

export type SlotWithStaff = {
  start_time: string;
  staff_id: string;
  staff_name: string;
};
