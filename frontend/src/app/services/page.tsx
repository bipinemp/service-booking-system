"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Clock, Search } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { EmptyState, ErrorAlert, LoadingState } from "@/components/FeedbackStates";
import { api, ApiError } from "@/lib/api";
import type { Service } from "@/types";

export default function ServicesPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [sortBy, setSortBy] = useState("created_at");
  const [sortOrder, setSortOrder] = useState("desc");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadServices = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.services.list({
        search: search || undefined,
        category: category || undefined,
        sort_by: sortBy,
        sort_order: sortOrder,
        page,
        limit: 9,
      });
      setServices(res.items);
      setPages(res.pages);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load services.");
    } finally {
      setLoading(false);
    }
  }, [search, category, sortBy, sortOrder, page]);

  useEffect(() => {
    loadServices();
  }, [loadServices]);

  return (
    <AppShell>
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Available Services</h1>
        <p className="text-sm text-slate-500">Find a service and schedule an appointment.</p>
      </div>

      <div className="mt-5 grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-4">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search services..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-slate-900 focus:outline-none"
          />
        </div>

        <input
          type="text"
          value={category}
          onChange={(e) => {
            setPage(1);
            setCategory(e.target.value);
          }}
          placeholder="Filter by category (e.g. Cleaning)"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
        />

        <select
          value={`${sortBy}:${sortOrder}`}
          onChange={(e) => {
            const [col, ord] = e.target.value.split(":");
            setSortBy(col);
            setSortOrder(ord);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
        >
          <option value="created_at:desc">Newest first</option>
          <option value="price:asc">Price: Low to High</option>
          <option value="price:desc">Price: High to Low</option>
          <option value="name:asc">Name: A to Z</option>
        </select>
      </div>

      <div className="mt-6">
        {loading ? (
          <LoadingState message="Loading services..." />
        ) : error ? (
          <ErrorAlert message={error} />
        ) : services.length === 0 ? (
          <EmptyState title="No matching services" description="Try adjusting your search or category filter." />
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {services.map((service) => (
                <div
                  key={service.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div>
                    <span className="inline-block rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                      {service.category}
                    </span>
                    <h2 className="mt-2 text-lg font-semibold text-slate-900">{service.name}</h2>
                    <p className="mt-1 line-clamp-2 text-sm text-slate-600">{service.description}</p>
                  </div>

                  <div className="mt-5 border-t border-slate-100 pt-4">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-lg font-bold text-slate-900">${service.price}</span>
                      <span className="inline-flex items-center gap-1 text-slate-500">
                        <Clock className="h-4 w-4" />
                        {service.duration_minutes} mins
                      </span>
                    </div>
                    <div className="mt-3 flex gap-2">
                      <Link
                        href={`/services/${service.id}`}
                        className="flex-1 rounded-lg border border-slate-300 py-2 text-center text-sm font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Details
                      </Link>
                      <Link
                        href={`/bookings/new?serviceId=${service.id}`}
                        className="flex-1 rounded-lg bg-slate-900 py-2 text-center text-sm font-medium text-white hover:bg-slate-800"
                      >
                        Book Now
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {pages > 1 ? (
              <div className="mt-6 flex items-center justify-center gap-3">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium disabled:opacity-50"
                >
                  Previous
                </button>
                <span className="text-sm text-slate-600">
                  Page {page} of {pages}
                </span>
                <button
                  disabled={page >= pages}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            ) : null}
          </>
        )}
      </div>
    </AppShell>
  );
}
