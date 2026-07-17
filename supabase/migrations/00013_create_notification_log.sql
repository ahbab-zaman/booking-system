create table public.notification_log (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid references public.bookings(id) on delete set null,
  type text not null check (type in (
    'booking_confirmed',
    'booking_cancelled',
    'booking_rescheduled',
    'staff_invited',
    'reminder_sent'
  )),
  status text not null check (status in ('sent', 'failed')),
  sent_at timestamptz,
  error_message text,
  retry_count integer not null default 0,
  created_at timestamptz not null default now()
);

create index idx_notification_log_booking on public.notification_log(booking_id);
