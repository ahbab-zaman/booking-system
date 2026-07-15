"use client";

import { useState, useCallback } from "react";
import { createService, updateService, deleteService } from "@/actions/services";
import type { Service } from "@/types";

type Props = {
  initialServices: Service[];
};

type EditingState = {
  id: string;
  name: string;
  duration_minutes: number;
  price: number;
};

function formatPrice(cents: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents);
}

export function ServicesList({ initialServices }: Props) {
  const [services, setServices] = useState<Service[]>(initialServices);
  const [error, setError] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [addName, setAddName] = useState("");
  const [addDuration, setAddDuration] = useState("");
  const [addPrice, setAddPrice] = useState("");
  const [addPending, setAddPending] = useState(false);
  const [editing, setEditing] = useState<EditingState | null>(null);
  const [editPending, setEditPending] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [deletePending, setDeletePending] = useState(false);

  const handleAdd = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setAddPending(true);
    setError(null);

    const name = addName.trim();
    const duration = parseInt(addDuration, 10);
    const price = parseFloat(addPrice);

    if (!name || isNaN(duration) || duration <= 0 || isNaN(price) || price < 0) {
      setError("Please fill in all fields correctly");
      setAddPending(false);
      return;
    }

    const result = await createService({ name, duration_minutes: duration, price });

    if (result.error) {
      setError(result.error);
      setAddPending(false);
      return;
    }

    if (result.data) {
      setServices((prev) => [...prev, result.data as Service]);
    }

    setShowAddForm(false);
    setAddName("");
    setAddDuration("");
    setAddPrice("");
    setAddPending(false);
  }, [addName, addDuration, addPrice]);

  const handleToggleActive = useCallback(async (service: Service) => {
    setError(null);

    setServices((prev) =>
      prev.map((s) => (s.id === service.id ? { ...s, active: !s.active } : s)),
    );

    const result = await updateService(service.id, { active: !service.active });

    if (result.error) {
      setServices((prev) =>
        prev.map((s) => (s.id === service.id ? { ...s, active: service.active } : s)),
      );
      setError(result.error);
    }
  }, []);

  const startEditing = useCallback((service: Service) => {
    setEditing({
      id: service.id,
      name: service.name,
      duration_minutes: service.duration_minutes,
      price: service.price,
    });
  }, []);

  const cancelEditing = useCallback(() => {
    setEditing(null);
  }, []);

  const handleEditSave = useCallback(async () => {
    if (!editing) return;

    setEditPending(true);
    setError(null);

    const result = await updateService(editing.id, {
      name: editing.name,
      duration_minutes: editing.duration_minutes,
      price: editing.price,
    });

    if (result.error) {
      setError(result.error);
      setEditPending(false);
      return;
    }

    setServices((prev) =>
      prev.map((s) =>
        s.id === editing.id
          ? { ...s, name: editing.name, duration_minutes: editing.duration_minutes, price: editing.price }
          : s,
      ),
    );

    setEditing(null);
    setEditPending(false);
  }, [editing]);

  const handleDelete = useCallback(async (id: string) => {
    setDeletePending(true);
    setError(null);

    const result = await deleteService(id);

    if (result.error) {
      setError(result.error);
      setDeletePending(false);
      return;
    }

    setServices((prev) => prev.filter((s) => s.id !== id));
    setDeleteConfirm(null);
    setDeletePending(false);
  }, []);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-text-primary">Services</h1>
          <p className="mt-1 text-sm text-text-secondary">
            Manage the services your business offers
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddForm((v) => !v)}
          className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground transition-opacity hover:opacity-90"
        >
          {showAddForm ? "Cancel" : "Add service"}
        </button>
      </div>

      {error && (
        <div className="rounded-md bg-error-light px-3 py-2 text-sm text-error">
          {error}
        </div>
      )}

      {showAddForm && (
        <form
          onSubmit={handleAdd}
          className="rounded-xl border border-border bg-surface p-6 shadow-sm"
        >
          <h2 className="mb-4 text-base font-semibold text-text-primary">
            New service
          </h2>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="add-name" className="text-sm font-medium text-text-primary">
                Name
              </label>
              <input
                id="add-name"
                type="text"
                required
                value={addName}
                onChange={(e) => setAddName(e.target.value)}
                className="rounded-md border border-border bg-surface px-3 py-2 text-sm text-text-primary placeholder-text-muted focus:border-accent focus:ring-1 focus:ring-accent"
                placeholder="e.g. Haircut"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="add-duration" className="text-sm font-medium text-text-primary">
                  Duration (min)
                </label>
                <input
                  id="add-duration"
                  type="number"
                  required
                  min={1}
                  value={addDuration}
                  onChange={(e) => setAddDuration(e.target.value)}
                  className="rounded-md border border-border bg-surface px-3 py-2 text-sm text-text-primary placeholder-text-muted focus:border-accent focus:ring-1 focus:ring-accent"
                  placeholder="30"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="add-price" className="text-sm font-medium text-text-primary">
                  Price
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-text-muted">
                    $
                  </span>
                  <input
                    id="add-price"
                    type="number"
                    required
                    min={0}
                    step="0.01"
                    value={addPrice}
                    onChange={(e) => setAddPrice(e.target.value)}
                    className="w-full rounded-md border border-border bg-surface px-7 py-2 text-sm text-text-primary placeholder-text-muted focus:border-accent focus:ring-1 focus:ring-accent"
                    placeholder="0.00"
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium text-text-primary"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={addPending}
                className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {addPending ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
        </form>
      )}

      {services.length === 0 && !showAddForm ? (
        <div className="flex flex-col items-center gap-2 py-16">
          <p className="text-sm text-text-muted">
            No services yet. Add your first service to get started.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {services.map((service) => (
            <div
              key={service.id}
              className="rounded-xl border border-border bg-surface p-6 shadow-sm"
            >
              {editing?.id === service.id ? (
                <div className="flex flex-col gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-medium text-text-primary">Name</label>
                    <input
                      type="text"
                      required
                      value={editing.name}
                      onChange={(e) =>
                        setEditing((prev) => prev ? { ...prev, name: e.target.value } : null)
                      }
                      className="rounded-md border border-border bg-surface px-3 py-2 text-sm text-text-primary focus:border-accent focus:ring-1 focus:ring-accent"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-sm font-medium text-text-primary">
                        Duration (min)
                      </label>
                      <input
                        type="number"
                        required
                        min={1}
                        value={editing.duration_minutes}
                        onChange={(e) =>
                          setEditing((prev) =>
                            prev ? { ...prev, duration_minutes: parseInt(e.target.value) || 0 } : null,
                          )
                        }
                        className="rounded-md border border-border bg-surface px-3 py-2 text-sm text-text-primary focus:border-accent focus:ring-1 focus:ring-accent"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-sm font-medium text-text-primary">Price</label>
                      <div className="relative">
                        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-text-muted">
                          $
                        </span>
                        <input
                          type="number"
                          required
                          min={0}
                          step="0.01"
                          value={editing.price}
                          onChange={(e) =>
                            setEditing((prev) =>
                              prev ? { ...prev, price: parseFloat(e.target.value) || 0 } : null,
                            )
                          }
                          className="w-full rounded-md border border-border bg-surface px-7 py-2 text-sm text-text-primary focus:border-accent focus:ring-1 focus:ring-accent"
                        />
                      </div>
                    </div>
                  </div>
                  <div className="flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={cancelEditing}
                      disabled={editPending}
                      className="rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium text-text-primary"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleEditSave}
                      disabled={editPending}
                      className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
                    >
                      {editPending ? "Saving..." : "Save"}
                    </button>
                  </div>
                </div>
              ) : deleteConfirm === service.id ? (
                <div className="flex flex-col gap-4">
                  <p className="text-sm text-text-primary">
                    Are you sure you want to delete <strong>{service.name}</strong>? This action
                    cannot be undone.
                  </p>
                  <div className="flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => setDeleteConfirm(null)}
                      disabled={deletePending}
                      className="rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium text-text-primary"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(service.id)}
                      disabled={deletePending}
                      className="rounded-md border border-error/40 bg-surface px-4 py-2 text-sm font-medium text-error"
                    >
                      {deletePending ? "Deleting..." : "Delete"}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between">
                  <div className="flex flex-1 items-center gap-4">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-sm font-medium text-text-primary">
                        {service.name}
                      </span>
                      <span className="text-xs text-text-muted">
                        {service.duration_minutes} min
                      </span>
                    </div>
                    <span className="text-sm font-medium text-text-primary">
                      {formatPrice(service.price)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleToggleActive(service)}
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        service.active
                          ? "bg-info-light text-info-foreground"
                          : "bg-surface-muted text-text-secondary"
                      }`}
                    >
                      {service.active ? "Active" : "Inactive"}
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => startEditing(service)}
                      className="rounded-md border border-border bg-surface px-3 py-1.5 text-sm font-medium text-text-primary"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteConfirm(service.id)}
                      className="rounded-md border border-error/40 bg-surface px-3 py-1.5 text-sm font-medium text-error"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
