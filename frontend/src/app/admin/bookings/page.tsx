"use client";

import { useCallback, useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { EmptyState, ErrorAlert, LoadingState } from "@/components/FeedbackStates";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { StatusBadge } from "@/components/StatusBadge";
import { api, ApiError } from "@/lib/api";
import type { Booking, BookingStatus } from "@/types";

const NEXT_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["IN_PROGRESS", "CANCELLED"],
  IN_PROGRESS: ["COMPLETED"],
  COMPLETED: [],
  CANCELLED: [],
};

export default function AdminBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.admin.listBookings({
        status: statusFilter || undefined,
        date: dateFilter || undefined,
        search: search || undefined,
        page,
        limit: 10,
      });
      setBookings(res.items);
      setPages(res.pages);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load customer bookings.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, dateFilter, search, page]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleTransition = async (id: number, nextStatus: BookingStatus) => {
    setUpdatingId(id);
    setError(null);
    try {
      await api.admin.updateBookingStatus(id, nextStatus);
      await loadBookings();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to update booking status.");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <AppShell>
      <ProtectedRoute allowedRoles={["admin"]}>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Manage Bookings</h1>
          <p className="text-sm text-slate-500">Filter customer orders and progress them through valid status transitions.</p>
        </div>

        <div className="mt-5 grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-3">
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search customer or service..."
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />

          <select
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value);
            }}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="">All Statuses</option>
            <option value="PENDING">PENDING</option>
            <option value="CONFIRMED">CONFIRMED</option>
            <option value="IN_PROGRESS">IN PROGRESS</option>
            <option value="COMPLETED">COMPLETED</option>
            <option value="CANCELLED">CANCELLED</option>
          </select>

          <input
            type="date"
            value={dateFilter}
            onChange={(e) => {
              setPage(1);
              setDateFilter(e.target.value);
            }}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        {error ? (
          <div className="mt-4">
            <ErrorAlert message={error} />
          </div>
        ) : null}

        <div className="mt-5">
          {loading ? (
            <LoadingState message="Loading customer bookings..." />
          ) : bookings.length === 0 ? (
            <EmptyState title="No bookings found" description="No bookings match the active filters." />
          ) : (
            <>
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-3">ID</th>
                        <th className="px-4 py-3">Customer</th>
                        <th className="px-4 py-3">Service</th>
                        <th className="px-4 py-3">Scheduled</th>
                        <th className="px-4 py-3">Price</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Update Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {bookings.map((b) => {
                        const allowedNext = NEXT_TRANSITIONS[b.status];
                        return (
                          <tr key={b.id} className="hover:bg-slate-50">
                            <td className="px-4 py-3 text-slate-500">#{b.id}</td>
                            <td className="px-4 py-3">
                              <p className="font-medium text-slate-900">{b.customer.full_name}</p>
                              <p className="text-xs text-slate-500">{b.customer.email}</p>
                            </td>
                            <td className="px-4 py-3 font-medium text-slate-800">{b.service.name}</td>
                            <td className="px-4 py-3 text-slate-600">{new Date(b.scheduled_at).toLocaleString()}</td>
                            <td className="px-4 py-3 font-medium text-slate-900">${b.total_price}</td>
                            <td className="px-4 py-3">
                              <StatusBadge status={b.status} />
                            </td>
                            <td className="px-4 py-3 text-right">
                              {allowedNext.length === 0 ? (
                                <span className="text-xs text-slate-400">Final</span>
                              ) : (
                                <div className="inline-flex flex-wrap justify-end gap-1.5">
                                  {allowedNext.map((next) => (
                                    <button
                                      key={next}
                                      disabled={updatingId === b.id}
                                      onClick={() => handleTransition(b.id, next)}
                                      className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                                        next === "CANCELLED"
                                          ? "border border-rose-300 text-rose-700 hover:bg-rose-50"
                                          : "bg-slate-900 text-white hover:bg-slate-800"
                                      } disabled:opacity-50`}
                                    >
                                      {next.replace("_", " ")}
                                    </button>
                                  ))}
                                </div>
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
