"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, CalendarPlus, Clock, Tag } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ErrorAlert, LoadingState } from "@/components/FeedbackStates";
import { api, ApiError } from "@/lib/api";
import type { Service } from "@/types";

export default function ServiceDetailsPage() {
  const params = useParams<{ id: string }>();
  const [service, setService] = useState<Service | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const id = Number(params.id);
    if (!id) {
      setError("Invalid service ID.");
      setLoading(false);
      return;
    }
    api.services
      .get(id)
      .then(setService)
      .catch((err) => setError(err instanceof ApiError ? err.message : "Failed to load service."))
      .finally(() => setLoading(false));
  }, [params.id]);

  return (
    <AppShell>
      <Link href="/services" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900">
        <ArrowLeft className="h-4 w-4" />
        Back to Services
      </Link>

      <div className="mt-5">
        {loading ? (
          <LoadingState message="Loading service details..." />
        ) : error ? (
          <ErrorAlert message={error} />
        ) : service ? (
          <div className="mx-auto max-w-3xl rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                  <Tag className="h-3.5 w-3.5" />
                  {service.category}
                </span>
                <h1 className="mt-3 text-2xl font-bold text-slate-900 sm:text-3xl">{service.name}</h1>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-slate-900">${service.price}</p>
                <p className="mt-1 inline-flex items-center gap-1 text-sm text-slate-500">
                  <Clock className="h-4 w-4" />
                  {service.duration_minutes} minutes
                </p>
              </div>
            </div>

            <div className="mt-6 border-t border-slate-100 pt-6">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Description</h2>
              <p className="mt-2 whitespace-pre-line text-slate-700">{service.description}</p>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-6">
              <span
                className={`rounded-full px-3 py-1 text-xs font-medium ${
                  service.is_active ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-700"
                }`}
              >
                {service.is_active ? "Available for booking" : "Currently unavailable"}
              </span>

              {service.is_active ? (
                <Link
                  href={`/bookings/new?serviceId=${service.id}`}
                  className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
                >
                  <CalendarPlus className="h-4 w-4" />
                  Book This Service
                </Link>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </AppShell>
  );
}
