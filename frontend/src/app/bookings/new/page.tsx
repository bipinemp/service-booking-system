"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { ErrorAlert, LoadingState } from "@/components/FeedbackStates";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { api, ApiError } from "@/lib/api";
import type { Service } from "@/types";

function BookingCreationForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialServiceId = searchParams.get("serviceId") || "";

  const [services, setServices] = useState<Service[]>([]);
  const [serviceId, setServiceId] = useState(initialServiceId);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("10:00");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.services
      .list({ active_only: true, limit: 100 })
      .then((res) => {
        setServices(res.items);
        if (!initialServiceId && res.items.length > 0) {
          setServiceId(String(res.items[0].id));
        }
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : "Failed to load services."))
      .finally(() => setLoading(false));
  }, [initialServiceId]);

  const selectedService = services.find((s) => String(s.id) === serviceId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!serviceId || !date || !time) {
      setError("Please select a service, date, and time.");
      return;
    }

    const scheduledAt = new Date(`${date}T${time}:00`);
    if (Number.isNaN(scheduledAt.getTime()) || scheduledAt <= new Date()) {
      setError("Please select a valid future date and time.");
      return;
    }

    setSubmitting(true);
    try {
      await api.bookings.create({
        service_id: Number(serviceId),
        scheduled_at: scheduledAt.toISOString(),
        notes: notes.trim() || undefined,
      });
      router.push("/bookings");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to create booking.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingState message="Loading available services..." />;

  return (
    <div className="mx-auto max-w-xl rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h1 className="text-xl font-bold text-slate-900">Create a New Booking</h1>
      <p className="mt-1 text-sm text-slate-500">Choose your service and preferred schedule.</p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        {error ? <ErrorAlert message={error} /> : null}

        <div>
          <label className="block text-sm font-medium text-slate-700">Service</label>
          <select
            required
            value={serviceId}
            onChange={(e) => setServiceId(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
          >
            <option value="">Select a service</option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} — ${s.price} ({s.duration_minutes} mins)
              </option>
            ))}
          </select>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-slate-700">Date</label>
            <input
              type="date"
              required
              value={date}
              min={new Date().toISOString().split("T")[0]}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">Time</label>
            <input
              type="time"
              required
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700">Booking Details / Notes (optional)</label>
          <textarea
            rows={3}
            maxLength={1000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Address, access instructions, or special requests..."
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
          />
        </div>

        {selectedService ? (
          <div className="rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
            <div className="flex justify-between">
              <span>Selected: {selectedService.name}</span>
              <span className="font-bold text-slate-900">${selectedService.price}</span>
            </div>
          </div>
        ) : null}

        <button
          type="submit"
          disabled={submitting || services.length === 0}
          className="w-full rounded-lg bg-slate-900 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
        >
          {submitting ? "Submitting..." : "Confirm Booking"}
        </button>
      </form>
    </div>
  );
}

export default function NewBookingPage() {
  return (
    <AppShell>
      <ProtectedRoute allowedRoles={["customer", "admin"]}>
        <Suspense fallback={<LoadingState message="Loading booking form..." />}>
          <BookingCreationForm />
        </Suspense>
      </ProtectedRoute>
    </AppShell>
  );
}
