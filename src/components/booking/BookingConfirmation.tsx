"use client";

import { format, toZonedTime } from "date-fns-tz";

type Props = {
  businessName: string;
  customerName: string;
  customerEmail: string;
  serviceName: string;
  staffName: string;
  startTime: string;
  timezone: string;
};

export function BookingConfirmation({
  businessName,
  customerName,
  customerEmail,
  serviceName,
  staffName,
  startTime,
  timezone,
}: Props) {
  const zonedTime = toZonedTime(new Date(startTime), timezone);
  const formattedTime = format(zonedTime, "EEEE, MMM d, yyyy 'at' h:mm a", {
    timeZone: timezone,
  });

  return (
    <div className="rounded-xl border border-border bg-surface p-6 shadow-sm">
      <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-success-lightest">
        <svg
          className="h-6 w-6 text-success"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={2}
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
        </svg>
      </div>

      <h2 className="mb-1 text-base font-semibold text-text-primary">Booking confirmed!</h2>
      <p className="mb-6 text-sm text-text-muted">
        A confirmation email has been sent to {customerEmail}.
      </p>

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between rounded-lg border border-border-light bg-surface-secondary px-4 py-3">
          <span className="text-sm text-text-muted">Service</span>
          <span className="text-sm font-medium text-text-primary">{serviceName}</span>
        </div>
        <div className="flex items-center justify-between rounded-lg border border-border-light bg-surface-secondary px-4 py-3">
          <span className="text-sm text-text-muted">Staff</span>
          <span className="text-sm font-medium text-text-primary">{staffName}</span>
        </div>
        <div className="flex items-center justify-between rounded-lg border border-border-light bg-surface-secondary px-4 py-3">
          <span className="text-sm text-text-muted">Date & time</span>
          <span className="text-sm font-medium text-text-primary">{formattedTime}</span>
        </div>
        <div className="flex items-center justify-between rounded-lg border border-border-light bg-surface-secondary px-4 py-3">
          <span className="text-sm text-text-muted">Customer</span>
          <span className="text-sm font-medium text-text-primary">{customerName}</span>
        </div>
      </div>

      <p className="mt-6 text-xs text-text-muted">
        Your booking at {businessName} is confirmed. You can manage or cancel your
        booking using the link in your confirmation email.
      </p>
    </div>
  );
}
