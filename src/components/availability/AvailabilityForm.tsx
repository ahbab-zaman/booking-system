"use client";

import { useState, useCallback } from "react";
import { saveAvailabilitySlots, addTimeOff, removeTimeOff } from "@/actions/availability";
import type { Availability, TimeOff } from "@/types";

type Props = {
  staffId: string;
  initialAvailability: Availability[];
  initialTimeOff: TimeOff[];
};

const DAYS = [
  { value: 0, label: "Sunday" },
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
  { value: 6, label: "Saturday" },
];

function todayStr(): string {
  return new Date().toISOString().split("T")[0];
}

type DaySlot = {
  enabled: boolean;
  start_time: string;
  end_time: string;
};

function buildInitialSlots(availability: Availability[]): Record<number, DaySlot> {
  const slots: Record<number, DaySlot> = {};
  for (const day of DAYS) {
    const existing = availability.find((a) => a.day_of_week === day.value);
    slots[day.value] = {
      enabled: !!existing,
      start_time: existing ? existing.start_time.slice(0, 5) : "09:00",
      end_time: existing ? existing.end_time.slice(0, 5) : "17:00",
    };
  }
  return slots;
}

export function AvailabilityForm({ staffId, initialAvailability, initialTimeOff }: Props) {
  const [slots, setSlots] = useState<Record<number, DaySlot>>(
    () => buildInitialSlots(initialAvailability),
  );
  const [timeOffs, setTimeOffs] = useState<TimeOff[]>(initialTimeOff);
  const [savePending, setSavePending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [showAddTimeOff, setShowAddTimeOff] = useState(false);
  const [toDateStart, setToDateStart] = useState(todayStr());
  const [toDateEnd, setToDateEnd] = useState(todayStr());
  const [toReason, setToReason] = useState("");
  const [toPending, setToPending] = useState(false);
  const [deletePending, setDeletePending] = useState<string | null>(null);

  const toggleDay = useCallback((day: number) => {
    setSlots((prev) => ({
      ...prev,
      [day]: { ...prev[day], enabled: !prev[day].enabled },
    }));
  }, []);

  const updateTime = useCallback((day: number, field: "start_time" | "end_time", value: string) => {
    setSlots((prev) => ({
      ...prev,
      [day]: { ...prev[day], [field]: value },
    }));
  }, []);

  const handleSaveAvailability = useCallback(async () => {
    setSavePending(true);
    setError(null);
    setSuccessMsg(null);

    const activeSlots = DAYS.filter((d) => slots[d.value].enabled)
      .map((d) => ({
        day_of_week: d.value,
        start_time: slots[d.value].start_time,
        end_time: slots[d.value].end_time,
      }))
      .filter((s) => s.start_time < s.end_time);

    const invalid = DAYS.filter((d) => slots[d.value].enabled)
      .filter((d) => slots[d.value].start_time >= slots[d.value].end_time);

    if (invalid.length > 0) {
      setError(
        `Fix time ranges for: ${invalid.map((d) => DAYS[d.value].label).join(", ")}`,
      );
      setSavePending(false);
      return;
    }

    const result = await saveAvailabilitySlots(staffId, activeSlots);

    if (result.error) {
      setError(result.error);
    } else {
      setSuccessMsg("Availability saved");
    }

    setSavePending(false);
  }, [staffId, slots]);

  const handleAddTimeOff = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setToPending(true);
    setError(null);

    if (toDateStart > toDateEnd) {
      setError("Start date must be before or equal to end date");
      setToPending(false);
      return;
    }

    const result = await addTimeOff(staffId, toDateStart, toDateEnd, toReason.trim() || undefined);

    if (result.error) {
      setError(result.error);
      setToPending(false);
      return;
    }

    if (result.data) {
      setTimeOffs((prev) => [...prev, result.data as TimeOff]);
    }

    setShowAddTimeOff(false);
    setToDateStart(todayStr());
    setToDateEnd(todayStr());
    setToReason("");
    setToPending(false);
  }, [staffId, toDateStart, toDateEnd, toReason]);

  const handleRemoveTimeOff = useCallback(async (id: string) => {
    setDeletePending(id);
    setError(null);

    const result = await removeTimeOff(id);

    if (result.error) {
      setError(result.error);
      setDeletePending(null);
      return;
    }

    setTimeOffs((prev) => prev.filter((t) => t.id !== id));
    setDeletePending(null);
  }, []);

  function formatDate(dateStr: string): string {
    const d = new Date(dateStr + "T00:00:00");
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  }

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-xl font-semibold text-text-primary">Availability</h1>
        <p className="mt-1 text-sm text-text-secondary">
          Set your recurring weekly working hours
        </p>
      </div>

      {error && (
        <div className="rounded-md bg-error-light px-3 py-2 text-sm text-error">{error}</div>
      )}
      {successMsg && (
        <div className="rounded-md bg-success-lightest px-3 py-2 text-sm text-success-foreground">
          {successMsg}
        </div>
      )}

      <div className="rounded-xl border border-border bg-surface p-6 shadow-sm">
        <h2 className="mb-4 text-base font-semibold text-text-primary">
          Weekly hours
        </h2>
        <div className="flex flex-col gap-3">
          {DAYS.map((day) => (
            <div key={day.value} className="flex items-center gap-4">
              <label className="flex w-28 items-center gap-2 text-sm text-text-primary">
                <input
                  type="checkbox"
                  checked={slots[day.value].enabled}
                  onChange={() => toggleDay(day.value)}
                  className="h-4 w-4 rounded border-border text-accent focus:ring-accent"
                />
                {day.label}
              </label>
              {slots[day.value].enabled && (
                <div className="flex items-center gap-2">
                  <input
                    type="time"
                    value={slots[day.value].start_time}
                    onChange={(e) => updateTime(day.value, "start_time", e.target.value)}
                    className="rounded-md border border-border bg-surface px-3 py-1.5 text-sm text-text-primary focus:border-accent focus:ring-1 focus:ring-accent"
                  />
                  <span className="text-sm text-text-muted">to</span>
                  <input
                    type="time"
                    value={slots[day.value].end_time}
                    onChange={(e) => updateTime(day.value, "end_time", e.target.value)}
                    className="rounded-md border border-border bg-surface px-3 py-1.5 text-sm text-text-primary focus:border-accent focus:ring-1 focus:ring-accent"
                  />
                </div>
              )}
            </div>
          ))}
        </div>
        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={handleSaveAvailability}
            disabled={savePending}
            className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {savePending ? "Saving..." : "Save hours"}
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-surface p-6 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-text-primary">Time off</h2>
          <button
            type="button"
            onClick={() => setShowAddTimeOff((v) => !v)}
            className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground transition-opacity hover:opacity-90"
          >
            {showAddTimeOff ? "Cancel" : "Add time off"}
          </button>
        </div>

        {showAddTimeOff && (
          <form onSubmit={handleAddTimeOff} className="mb-6 flex flex-col gap-4 rounded-lg border border-border-light bg-surface-secondary p-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="to-start" className="text-sm font-medium text-text-primary">
                  Start date
                </label>
                <input
                  id="to-start"
                  type="date"
                  required
                  value={toDateStart}
                  onChange={(e) => setToDateStart(e.target.value)}
                  className="rounded-md border border-border bg-surface px-3 py-2 text-sm text-text-primary focus:border-accent focus:ring-1 focus:ring-accent"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="to-end" className="text-sm font-medium text-text-primary">
                  End date
                </label>
                <input
                  id="to-end"
                  type="date"
                  required
                  value={toDateEnd}
                  onChange={(e) => setToDateEnd(e.target.value)}
                  className="rounded-md border border-border bg-surface px-3 py-2 text-sm text-text-primary focus:border-accent focus:ring-1 focus:ring-accent"
                />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="to-reason" className="text-sm font-medium text-text-primary">
                Reason
                <span className="ml-1 text-xs font-normal text-text-muted">(optional)</span>
              </label>
              <input
                id="to-reason"
                type="text"
                value={toReason}
                onChange={(e) => setToReason(e.target.value)}
                className="rounded-md border border-border bg-surface px-3 py-2 text-sm text-text-primary placeholder-text-muted focus:border-accent focus:ring-1 focus:ring-accent"
                placeholder="e.g. Vacation"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={toPending}
                className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {toPending ? "Adding..." : "Add"}
              </button>
            </div>
          </form>
        )}

        {timeOffs.length === 0 ? (
          <p className="text-sm text-text-muted">No time off scheduled.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {timeOffs.map((to) => (
              <div
                key={to.id}
                className="flex items-center justify-between rounded-lg border border-border-light bg-surface-secondary px-4 py-3"
              >
                <div className="flex flex-col gap-0.5">
                  <span className="text-sm font-medium text-text-primary">
                    {formatDate(to.date_start)} – {formatDate(to.date_end)}
                  </span>
                  {to.reason && (
                    <span className="text-xs text-text-muted">{to.reason}</span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveTimeOff(to.id)}
                  disabled={deletePending === to.id}
                  className="rounded-md border border-error/40 bg-surface px-3 py-1 text-sm font-medium text-error disabled:opacity-50"
                >
                  {deletePending === to.id ? "..." : "Remove"}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
