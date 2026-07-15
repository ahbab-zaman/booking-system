import { fromZonedTime, format } from "date-fns-tz";

export function resolveSlotToUTC(dateStr: string, timeStr: string, timezone: string): Date {
  const localDateTime = `${dateStr}T${timeStr}:00`;
  return fromZonedTime(localDateTime, timezone);
}

export function formatUTCInTimezone(
  utcIsoString: string,
  timezone: string,
  formatStr: string,
): string {
  return format(new Date(utcIsoString), formatStr, { timeZone: timezone });
}

export function formatDateOnly(dateStr: string): string {
  return format(new Date(`${dateStr}T12:00:00`), "MMM d, yyyy");
}
