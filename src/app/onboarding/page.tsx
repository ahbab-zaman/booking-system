"use client";

import { useState, useCallback, useRef } from "react";
import Image from "next/image";
import { createBusiness, checkSlug } from "@/actions/business";

const COMMON_TIMEZONES = [
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "America/Anchorage",
  "Pacific/Honolulu",
  "America/Toronto",
  "America/Vancouver",
  "America/Mexico_City",
  "America/Sao_Paulo",
  "America/Argentina/Buenos_Aires",
  "Europe/London",
  "Europe/Paris",
  "Europe/Berlin",
  "Europe/Madrid",
  "Europe/Rome",
  "Europe/Amsterdam",
  "Europe/Stockholm",
  "Europe/Moscow",
  "Europe/Istanbul",
  "Asia/Dubai",
  "Asia/Kolkata",
  "Asia/Bangkok",
  "Asia/Singapore",
  "Asia/Shanghai",
  "Asia/Tokyo",
  "Asia/Seoul",
  "Australia/Sydney",
  "Australia/Melbourne",
  "Pacific/Auckland",
  "Africa/Cairo",
  "Africa/Lagos",
  "Africa/Johannesburg",
];

export default function OnboardingPage() {
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugStatus, setSlugStatus] = useState<"idle" | "checking" | "available" | "taken">("idle");
  const [timezone, setTimezone] = useState("");
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const slugTimer = useRef<ReturnType<typeof setTimeout>>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSlugChange = useCallback((value: string) => {
    const cleaned = value.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 60);
    setSlug(cleaned);

    if (slugTimer.current) clearTimeout(slugTimer.current);

    if (cleaned.length < 3) {
      setSlugStatus("idle");
      return;
    }

    setSlugStatus("checking");

    slugTimer.current = setTimeout(async () => {
      const result = await checkSlug(cleaned);
      if (result.success) {
        setSlugStatus(result.available ? "available" : "taken");
      } else {
        setSlugStatus("idle");
      }
    }, 400);
  }, []);

  const handleLogoChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLogoFile(file);

    const reader = new FileReader();
    reader.onload = (ev) => {
      setLogoPreview(ev.target?.result as string);
    };
    reader.readAsDataURL(file);
  }, []);

  const clearLogo = useCallback(() => {
    setLogoFile(null);
    setLogoPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, []);

  const handleSubmit = useCallback(
    async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      setPending(true);
      setError(null);

      const formData = new FormData(e.currentTarget);

      if (logoFile) {
        formData.set("logo", logoFile);
      }

      const result = await createBusiness(formData);

      if (result?.error) {
        setError(result.error);
        setPending(false);
      }
    },
    [logoFile],
  );

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col gap-2">
          <h1 className="text-2xl font-semibold text-text-primary">
            Set up your business
          </h1>
          <p className="text-sm text-text-secondary">
            Create your SlotFlow workspace to get started
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
          {error && (
            <div className="rounded-md bg-error-light px-3 py-2 text-sm text-error">
              {error}
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="name"
              className="text-sm font-medium text-text-primary"
            >
              Business name
            </label>
            <input
              id="name"
              name="name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="rounded-md border border-border bg-surface px-3 py-2 text-sm text-text-primary placeholder-text-muted focus:border-accent focus:ring-1 focus:ring-accent"
              placeholder="e.g. Salon Deluxe"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="slug"
              className="text-sm font-medium text-text-primary"
            >
              Booking page URL
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-text-muted">
                slotflow.app/
              </span>
              <input
                id="slug"
                name="slug"
                type="text"
                required
                value={slug}
                onChange={(e) => handleSlugChange(e.target.value)}
                minLength={3}
                maxLength={60}
                className="w-full rounded-md border border-border bg-surface pl-[94px] pr-3 py-2 text-sm text-text-primary placeholder-text-muted focus:border-accent focus:ring-1 focus:ring-accent"
                placeholder="your-business"
              />
              {slug.length >= 3 && (
                <span className="absolute right-3 top-1/2 -translate-y-1/2">
                  {slugStatus === "checking" && (
                    <span className="text-xs text-text-muted">Checking...</span>
                  )}
                  {slugStatus === "available" && (
                    <span className="text-xs text-success">Available</span>
                  )}
                  {slugStatus === "taken" && (
                    <span className="text-xs text-error">Taken</span>
                  )}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="timezone"
              className="text-sm font-medium text-text-primary"
            >
              Timezone
            </label>
            <select
              id="timezone"
              name="timezone"
              required
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="rounded-md border border-border bg-surface px-3 py-2 text-sm text-text-primary focus:border-accent focus:ring-1 focus:ring-accent"
            >
              <option value="" disabled>
                Select your timezone
              </option>
              {COMMON_TIMEZONES.map((tz) => (
                <option key={tz} value={tz}>
                  {tz.replace("_", " ")}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-text-primary">
              Business logo
              <span className="ml-1 text-xs font-normal text-text-muted">
                (optional)
              </span>
            </label>
            <div className="flex items-center gap-4">
              {logoPreview ? (
                <div className="relative h-16 w-16 overflow-hidden rounded-lg border border-border">
                  <Image
                    src={logoPreview}
                    alt="Logo preview"
                    fill
                    className="object-cover"
                  />
                  <button
                    type="button"
                    onClick={clearLogo}
                    className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full border border-border bg-surface text-xs text-text-secondary hover:text-error"
                  >
                    ×
                  </button>
                </div>
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-lg border border-dashed border-border bg-surface-secondary">
                  <svg
                    className="h-6 w-6 text-text-muted"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                    />
                  </svg>
                </div>
              )}
              <div className="flex flex-col gap-1">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded-md border border-border bg-surface px-3 py-1.5 text-sm font-medium text-text-primary hover:bg-surface-secondary"
                >
                  {logoPreview ? "Change" : "Upload"}
                </button>
                <span className="text-xs text-text-muted">
                  PNG or JPG, up to 2MB
                </span>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg"
                className="hidden"
                onChange={handleLogoChange}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={pending || slugStatus === "checking" || slugStatus === "taken"}
            className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {pending ? "Creating..." : "Create business"}
          </button>
        </form>
      </div>
    </div>
  );
}
