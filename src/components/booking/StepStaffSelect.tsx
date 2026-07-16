"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase-client";

type Props = {
  serviceId: string;
  serviceName: string;
  serviceDuration: number;
  servicePrice: number;
  onSelect: (staff: { id: string; name: string } | null) => void;
  onBack: () => void;
};

function formatPrice(cents: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents);
}

export function StepStaffSelect({
  serviceId,
  serviceName,
  serviceDuration,
  servicePrice,
  onSelect,
  onBack,
}: Props) {
  const [staff, setStaff] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const { data, error: rpcError } = await supabase
        .rpc("get_public_staff_for_service", { p_service_id: serviceId });

      if (cancelled) return;

      if (rpcError) {
        setError("Failed to load staff");
        setLoading(false);
        return;
      }

      setStaff(data ?? []);
      setLoading(false);
    }

    load();
    return () => { cancelled = true; };
  }, [serviceId]);

  return (
    <div className="rounded-xl border border-border bg-surface p-6 shadow-sm">
      <button
        type="button"
        onClick={onBack}
        className="mb-4 text-sm text-accent hover:underline"
      >
        &larr; Change service
      </button>

      <div className="mb-4 rounded-lg border border-border-light bg-surface-secondary p-3">
        <span className="text-sm font-medium text-text-primary">{serviceName}</span>
        <span className="mx-2 text-text-muted">&middot;</span>
        <span className="text-sm text-text-muted">{serviceDuration} min</span>
        <span className="mx-2 text-text-muted">&middot;</span>
        <span className="text-sm font-medium text-text-primary">
          {formatPrice(servicePrice)}
        </span>
      </div>

      <h2 className="mb-1 text-base font-semibold text-text-primary">Select a staff member</h2>
      <p className="mb-4 text-sm text-text-muted">Choose who you&apos;d like to visit</p>

      {loading && (
        <p className="text-sm text-text-muted">Loading staff...</p>
      )}

      {error && (
        <p className="text-sm text-error">{error}</p>
      )}

      {!loading && !error && (
        <div className="flex flex-col gap-3">
          {staff.length > 1 && (
            <button
              type="button"
              onClick={() => onSelect(null)}
              className="flex items-center justify-between rounded-lg border border-border bg-surface-secondary p-4 text-left transition-colors hover:border-accent hover:bg-accent-muted"
            >
              <span className="text-sm font-medium text-text-primary">Any available</span>
              <span className="text-xs text-text-muted">Let us pick the best time</span>
            </button>
          )}

          {staff.map((member) => (
            <button
              key={member.id}
              type="button"
              onClick={() => onSelect(member)}
              className="flex items-center justify-between rounded-lg border border-border bg-surface-secondary p-4 text-left transition-colors hover:border-accent hover:bg-accent-muted"
            >
              <span className="text-sm font-medium text-text-primary">{member.name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
