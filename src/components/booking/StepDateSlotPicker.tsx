"use client";

import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/lib/supabase-client";
import {
  format,
  addMonths,
  subMonths,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  isToday,
  parseISO,
} from "date-fns";
import type { SlotWithStaff } from "@/types";

type Props = {
  businessId: string;
  serviceId: string;
  staffId: string | null;
  serviceDuration: number;
  businessTimezone: string;
  onSelect: (date: string, slot: SlotWithStaff) => void;
  onBack: () => void;
};

type PublicStaff = {
  id: string;
  name: string;
};

export function StepDateSlotPicker({
  serviceId,
  staffId,
  onSelect,
  onBack,
}: Props) {
  const [staffList, setStaffList] = useState<PublicStaff[]>([]);

  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [slots, setSlots] = useState<SlotWithStaff[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotError, setSlotError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadStaff() {
      if (!staffId) {
        const { data, error: rpcError } = await supabase
          .rpc("get_public_staff_for_service", { p_service_id: serviceId });

        if (cancelled) return;

        if (!rpcError && data) {
          setStaffList(data);
        }
      } else {
        setStaffList([]);
      }
    }

    loadStaff();
    return () => { cancelled = true; };
  }, [serviceId, staffId]);

  const targetStaffIds = useMemo(() => {
    if (staffId) return [staffId];
    return staffList.map((s) => s.id);
  }, [staffId, staffList]);

  const staffNameMap = useMemo(() => {
    const map: Record<string, string> = {};
    if (staffId) {
      map[staffId] = "";
    } else {
      for (const s of staffList) {
        map[s.id] = s.name;
      }
    }
    return map;
  }, [staffId, staffList]);

  useEffect(() => {
    if (!selectedDate) return;

    let cancelled = false;

    async function loadSlots() {
      setSlotsLoading(true);
      setSlotError(null);

      try {
        const allSlots: SlotWithStaff[] = [];

        for (const sid of targetStaffIds) {
          const { data, error: rpcError } = await supabase
            .rpc("get_available_slots", {
              p_staff_id: sid,
              p_service_id: serviceId,
              p_date: selectedDate,
            });

          if (cancelled) return;

          if (rpcError) {
            console.error("[StepDateSlotPicker] get_available_slots error:", rpcError);
            continue;
          }

          if (data) {
            for (const row of data) {
              allSlots.push({
                start_time: row.start_time,
                staff_id: sid,
                staff_name: staffNameMap[sid] || "",
              });
            }
          }
        }

        if (cancelled) return;

        allSlots.sort(
          (a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime(),
        );

        setSlots(allSlots);
      } catch {
        if (!cancelled) {
          setSlotError("Failed to load available times");
        }
      }

      if (!cancelled) {
        setSlotsLoading(false);
      }
    }

    loadSlots();
    return () => { cancelled = true; };
  }, [selectedDate, targetStaffIds, serviceId, staffNameMap]);

  const days = useMemo(() => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const calStart = startOfWeek(monthStart);
    const calEnd = endOfWeek(monthEnd);
    return eachDayOfInterval({ start: calStart, end: calEnd });
  }, [currentMonth]);

  const canGoBack = useMemo(() => {
    const now = new Date();
    return (
      !isSameMonth(currentMonth, now) &&
      currentMonth >= new Date(now.getFullYear(), now.getMonth(), 1)
    );
  }, [currentMonth]);

  const isDateAvailable = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return (day: Date) => day >= today && isSameMonth(day, currentMonth);
  }, [currentMonth]);

  function handleDateSelect(day: Date) {
    const dateStr = format(day, "yyyy-MM-dd");
    setSelectedDate(dateStr);
  }

  function handleSlotSelect(slot: SlotWithStaff) {
    onSelect(selectedDate!, slot);
  }

  const groupedSlots = useMemo(() => {
    const morning: SlotWithStaff[] = [];
    const afternoon: SlotWithStaff[] = [];
    const evening: SlotWithStaff[] = [];

    for (const slot of slots) {
      const hour = new Date(slot.start_time).getHours();
      if (hour < 12) {
        morning.push(slot);
      } else if (hour < 17) {
        afternoon.push(slot);
      } else {
        evening.push(slot);
      }
    }

    return { morning, afternoon, evening };
  }, [slots]);

  function formatSlotTime(utcIso: string): string {
    return format(new Date(utcIso), "h:mm a");
  }

  return (
    <div className="rounded-xl border border-border bg-surface p-6 shadow-sm">
      <button
        type="button"
        onClick={onBack}
        className="mb-4 text-sm text-accent hover:underline"
      >
        &larr; Change staff
      </button>

      <h2 className="mb-1 text-base font-semibold text-text-primary">Pick a date & time</h2>
      <p className="mb-6 text-sm text-text-muted">
        All times shown in your local timezone
      </p>

      <div className="mb-6">
        <div className="mb-3 flex items-center justify-between">
          <button
            type="button"
            disabled={!canGoBack}
            onClick={() => setCurrentMonth((m) => subMonths(m, 1))}
            className="rounded-md px-2 py-1 text-sm text-text-secondary transition-colors hover:bg-surface-secondary disabled:opacity-30"
          >
            &larr;
          </button>
          <span className="text-sm font-medium text-text-primary">
            {format(currentMonth, "MMMM yyyy")}
          </span>
          <button
            type="button"
            onClick={() => setCurrentMonth((m) => addMonths(m, 1))}
            className="rounded-md px-2 py-1 text-sm text-text-secondary transition-colors hover:bg-surface-secondary"
          >
            &rarr;
          </button>
        </div>

        <div className="grid grid-cols-7 gap-px">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
            <div key={day} className="pb-2 text-center text-xs font-medium text-text-muted">
              {day}
            </div>
          ))}
          {days.map((day, i) => {
            const selectable = isDateAvailable(day);
            const isSelected = selectedDate === format(day, "yyyy-MM-dd");
            const dayNum = format(day, "d");

            return (
              <button
                key={i}
                type="button"
                disabled={!selectable}
                onClick={() => handleDateSelect(day)}
                className={`rounded-md py-1.5 text-sm transition-colors ${
                  isSelected
                    ? "bg-accent text-accent-foreground"
                    : isToday(day) && selectable
                      ? "bg-accent-muted text-accent font-medium"
                      : selectable
                        ? "text-text-primary hover:bg-surface-secondary"
                        : "text-text-muted"
                }`}
              >
                {dayNum}
              </button>
            );
          })}
        </div>
      </div>

      {selectedDate && (
        <div>
          <h3 className="mb-3 text-sm font-medium text-text-primary">
            Available times for {format(parseISO(selectedDate), "MMMM d, yyyy")}
          </h3>

          {slotsLoading && (
            <p className="text-sm text-text-muted">Loading available times...</p>
          )}

          {slotError && (
            <p className="text-sm text-error">{slotError}</p>
          )}

          {!slotsLoading && !slotError && slots.length === 0 && (
            <p className="text-sm text-text-muted">No available times for this date.</p>
          )}

          {!slotsLoading && !slotError && (
            <div className="flex flex-col gap-4">
              {groupedSlots.morning.length > 0 && (
                <div>
                  <p className="mb-2 text-xs font-medium uppercase text-text-muted">Morning</p>
                  <div className="flex flex-wrap gap-2">
                    {groupedSlots.morning.map((slot, i) => (
                      <button
                        key={`${slot.staff_id}-${slot.start_time}-${i}`}
                        type="button"
                        onClick={() => handleSlotSelect(slot)}
                        className="rounded-md border border-border px-4 py-2 text-sm text-text-primary transition-colors hover:border-accent hover:bg-accent-muted"
                      >
                        {formatSlotTime(slot.start_time)}
                        {slot.staff_name && (
                          <span className="ml-1 text-xs text-text-muted">{slot.staff_name}</span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {groupedSlots.afternoon.length > 0 && (
                <div>
                  <p className="mb-2 text-xs font-medium uppercase text-text-muted">Afternoon</p>
                  <div className="flex flex-wrap gap-2">
                    {groupedSlots.afternoon.map((slot, i) => (
                      <button
                        key={`${slot.staff_id}-${slot.start_time}-${i}`}
                        type="button"
                        onClick={() => handleSlotSelect(slot)}
                        className="rounded-md border border-border px-4 py-2 text-sm text-text-primary transition-colors hover:border-accent hover:bg-accent-muted"
                      >
                        {formatSlotTime(slot.start_time)}
                        {slot.staff_name && (
                          <span className="ml-1 text-xs text-text-muted">{slot.staff_name}</span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {groupedSlots.evening.length > 0 && (
                <div>
                  <p className="mb-2 text-xs font-medium uppercase text-text-muted">Evening</p>
                  <div className="flex flex-wrap gap-2">
                    {groupedSlots.evening.map((slot, i) => (
                      <button
                        key={`${slot.staff_id}-${slot.start_time}-${i}`}
                        type="button"
                        onClick={() => handleSlotSelect(slot)}
                        className="rounded-md border border-border px-4 py-2 text-sm text-text-primary transition-colors hover:border-accent hover:bg-accent-muted"
                      >
                        {formatSlotTime(slot.start_time)}
                        {slot.staff_name && (
                          <span className="ml-1 text-xs text-text-muted">{slot.staff_name}</span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
