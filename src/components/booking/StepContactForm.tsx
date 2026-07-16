"use client";

import { format, toZonedTime } from "date-fns-tz";

type Props = {
  serviceName: string;
  serviceDuration: number;
  servicePrice: number;
  staffName: string;
  startTime: string;
  businessTimezone: string;
  name: string;
  email: string;
  phone: string;
  onNameChange: (v: string) => void;
  onEmailChange: (v: string) => void;
  onPhoneChange: (v: string) => void;
  onBack: () => void;
  onSubmit: () => void;
  pending: boolean;
};

function formatPrice(cents: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents);
}

export function StepContactForm({
  serviceName,
  serviceDuration,
  servicePrice,
  staffName,
  startTime,
  businessTimezone,
  name,
  email,
  phone,
  onNameChange,
  onEmailChange,
  onPhoneChange,
  onBack,
  onSubmit,
  pending,
}: Props) {
  const zonedTime = toZonedTime(new Date(startTime), businessTimezone);
  const formattedTime = format(zonedTime, "EEEE, MMM d, yyyy 'at' h:mm a", {
    timeZone: businessTimezone,
  });

  return (
    <div className="rounded-xl border border-border bg-surface p-6 shadow-sm">
      <button
        type="button"
        onClick={onBack}
        className="mb-4 text-sm text-accent hover:underline"
      >
        &larr; Change time
      </button>

      <h2 className="mb-4 text-base font-semibold text-text-primary">Complete your booking</h2>

      {/* Booking summary */}
      <div className="mb-6 rounded-lg border border-border-light bg-surface-secondary p-4">
        <div className="flex items-start justify-between">
          <div className="flex flex-col gap-1">
            <span className="text-sm font-medium text-text-primary">{serviceName}</span>
            <span className="text-xs text-text-muted">{serviceDuration} min</span>
            {staffName && (
              <span className="text-xs text-text-muted">with {staffName}</span>
            )}
            <span className="mt-1 text-sm font-medium text-text-primary">
              {formattedTime}
            </span>
          </div>
          <span className="text-sm font-semibold text-text-primary">
            {formatPrice(servicePrice)}
          </span>
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
        className="flex flex-col gap-4"
      >
        <div className="flex flex-col gap-1.5">
          <label htmlFor="contact-name" className="text-sm font-medium text-text-primary">
            Name <span className="text-error">*</span>
          </label>
          <input
            id="contact-name"
            type="text"
            required
            value={name}
            onChange={(e) => onNameChange(e.target.value)}
            className="rounded-md border border-border bg-surface px-3 py-2 text-sm text-text-primary placeholder-text-muted focus:border-accent focus:ring-1 focus:ring-accent"
            placeholder="Your full name"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="contact-email" className="text-sm font-medium text-text-primary">
            Email <span className="text-error">*</span>
          </label>
          <input
            id="contact-email"
            type="email"
            required
            value={email}
            onChange={(e) => onEmailChange(e.target.value)}
            className="rounded-md border border-border bg-surface px-3 py-2 text-sm text-text-primary placeholder-text-muted focus:border-accent focus:ring-1 focus:ring-accent"
            placeholder="your@email.com"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="contact-phone" className="text-sm font-medium text-text-primary">
            Phone
            <span className="ml-1 text-xs font-normal text-text-muted">(optional)</span>
          </label>
          <input
            id="contact-phone"
            type="tel"
            value={phone}
            onChange={(e) => onPhoneChange(e.target.value)}
            className="rounded-md border border-border bg-surface px-3 py-2 text-sm text-text-primary placeholder-text-muted focus:border-accent focus:ring-1 focus:ring-accent"
            placeholder="(555) 123-4567"
          />
        </div>

        <div className="mt-2 flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            className="rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium text-text-primary"
          >
            Back
          </button>
          <button
            type="submit"
            disabled={pending}
            className="rounded-md bg-accent px-6 py-2 text-sm font-medium text-accent-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {pending ? "Booking..." : "Confirm booking"}
          </button>
        </div>
      </form>
    </div>
  );
}
