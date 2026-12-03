"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { PlusCircle } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { EmptyState, ErrorAlert, LoadingState } from "@/components/FeedbackStates";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { StatusBadge } from "@/components/StatusBadge";
import { api, ApiError } from "@/lib/api";
import type { Booking, BookingStatus } from "@/types";

const STATUS_OPTIONS: (BookingStatus | "")[] = ["", "PENDING", "CONFIRMED", "IN_PROGRESS", "COMPLETED", "CANCELLED"];

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionId, setActionId] = useState<number | null>(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.bookings.listMine({
        status: statusFilter || undefined,
        page,
        limit: 10,
      });
      setBookings(res.items);
      setPages(res.pages);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load bookings.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, page]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleCancel = async (id: number) => {
    setActionId(id);
    setError(null);
    try {
      await api.bookings.cancel(id);
      await loadBookings();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not cancel booking.");
    } finally {
      setActionId(null);
    }
  };

  return (
    <AppShell>
      <ProtectedRoute allowedRoles={["customer", "admin"]}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">My Bookings</h1>
            <p className="text-sm text-slate-500">Track your service orders and cancel eligible bookings.</p>
          </div>
          <Link
            href="/bookings/new"
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
          >
            <PlusCircle className="h-4 w-4" />
            New Booking
          </Link>
        </div>

        <div className="mt-5 flex items-center gap-3">
          <select
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
          >
            <option value="">All Statuses</option>
            {STATUS_OPTIONS.filter(Boolean).map((st) => (
              <option key={st} value={st}>
                {st.replace("_", " ")}
              </option>
            ))}
          </select>
        </div>

        {error ? (
          <div className="mt-4">
            <ErrorAlert message={error} />
          </div>
        ) : null}

        <div className="mt-5">
          {loading ? (
            <LoadingState message="Loading your bookings..." />
          ) : bookings.length === 0 ? (
            <EmptyState
              title="No bookings found"
              description="You have no bookings matching the selected filter."
              action={
                <Link href="/services" className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white">
                  Browse Services
                </Link>
              }
            />
          ) : (
            <>
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-3">ID</th>
                        <th className="px-4 py-3">Service</th>
                        <th className="px-4 py-3">Scheduled At</th>
                        <th className="px-4 py-3">Notes</th>
                        <th className="px-4 py-3">Price</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {bookings.map((b) => {
                        const cancellable = b.status === "PENDING" || b.status === "CONFIRMED";
                        return (
                          <tr key={b.id} className="hover:bg-slate-50">
                            <td className="px-4 py-3 text-slate-500">#{b.id}</td>
                            <td className="px-4 py-3 font-medium text-slate-900">{b.service.name}</td>
                            <td className="px-4 py-3 text-slate-600">{new Date(b.scheduled_at).toLocaleString()}</td>
                            <td className="max-w-xs truncate px-4 py-3 text-slate-500">{b.notes || "—"}</td>
                            <td className="px-4 py-3 font-medium text-slate-900">${b.total_price}</td>
                            <td className="px-4 py-3">
                              <StatusBadge status={b.status} />
                            </td>
                            <td className="px-4 py-3 text-right">
                              {cancellable ? (
                                <button
                                  disabled={actionId === b.id}
                                  onClick={() => handleCancel(b.id)}
                                  className="rounded-lg border border-rose-300 px-3 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                                >
                                  {actionId === b.id ? "Cancelling..." : "Cancel"}
                                </button>
                              ) : (
                                <span className="text-xs text-slate-400">—</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {pages > 1 ? (
                <div className="mt-5 flex items-center justify-center gap-3">
                  <button
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm disabled:opacity-50"
                  >
                    Previous
                  </button>
                  <span className="text-sm text-slate-600">
                    Page {page} of {pages}
                  </span>
                  <button
                    disabled={page >= pages}
                    onClick={() => setPage((p) => p + 1)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
              ) : null}
            </>
          )}
        </div>
      </ProtectedRoute>
    </AppShell>
  );
}
