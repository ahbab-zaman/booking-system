"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase-client";

type Props = {
  businessId: string;
  onSelect: (service: { id: string; name: string; duration_minutes: number; price: number }) => void;
};

function formatPrice(cents: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents);
}

export function StepServiceSelect({ businessId, onSelect }: Props) {
  const [services, setServices] = useState<
    { id: string; name: string; duration_minutes: number; price: number }[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const { data, error: rpcError } = await supabase
        .rpc("get_public_services", { p_business_id: businessId });

      if (cancelled) return;

      if (rpcError) {
        setError("Failed to load services");
        setLoading(false);
        return;
      }

      setServices(data ?? []);
      setLoading(false);
    }

    load();
    return () => { cancelled = true; };
  }, [businessId]);

  if (loading) {
    return (
      <div className="rounded-xl border border-border bg-surface p-6 shadow-sm">
        <p className="text-sm text-text-muted">Loading services...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-border bg-surface p-6 shadow-sm">
        <p className="text-sm text-error">{error}</p>
      </div>
    );
  }

  if (services.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-surface p-6 shadow-sm">
        <p className="text-sm text-text-muted">No services available right now.</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border bg-surface p-6 shadow-sm">
      <h2 className="mb-1 text-base font-semibold text-text-primary">Select a service</h2>
      <p className="mb-4 text-sm text-text-muted">Choose what you&apos;d like to book</p>
      <div className="flex flex-col gap-3">
        {services.map((service) => (
          <button
            key={service.id}
            type="button"
            onClick={() => onSelect(service)}
            className="flex items-center justify-between rounded-lg border border-border bg-surface-secondary p-4 text-left transition-colors hover:border-accent hover:bg-accent-muted"
          >
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-medium text-text-primary">{service.name}</span>
              <span className="text-xs text-text-muted">{service.duration_minutes} min</span>
            </div>
            <span className="text-sm font-semibold text-text-primary">
              {formatPrice(service.price)}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
