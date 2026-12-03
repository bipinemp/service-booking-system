"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarCheck, Package, PlusCircle } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { EmptyState, ErrorAlert, LoadingState } from "@/components/FeedbackStates";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { StatusBadge } from "@/components/StatusBadge";
import { useAuth } from "@/context/AuthContext";
import { api, ApiError } from "@/lib/api";
import type { Booking } from "@/types";

export default function CustomerDashboardPage() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [totalBookings, setTotalBookings] = useState(0);
  const [serviceCount, setServiceCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    Promise.all([api.bookings.listMine({ limit: 5 }), api.services.list({ limit: 1 })])
      .then(([bookingRes, serviceRes]) => {
        setBookings(bookingRes.items);
        setTotalBookings(bookingRes.total);
        setServiceCount(serviceRes.total);
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : "Failed to load dashboard."))
      .finally(() => setLoading(false));
  }, [user]);

  return (
    <AppShell>
      <ProtectedRoute allowedRoles={["customer", "admin"]}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Welcome, {user?.full_name}</h1>
            <p className="text-sm text-slate-500">Overview of your service bookings and quick actions.</p>
          </div>
          <Link
            href="/bookings/new"
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
          >
            <PlusCircle className="h-4 w-4" />
            New Booking
          </Link>
        </div>

        {loading ? (
          <LoadingState message="Loading dashboard..." />
        ) : error ? (
          <div className="mt-6">
            <ErrorAlert message={error} />
          </div>
        ) : (
          <>
            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-sm font-medium">My Total Bookings</span>
                  <CalendarCheck className="h-4 w-4" />
                </div>
                <p className="mt-2 text-2xl font-bold text-slate-900">{totalBookings}</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-sm font-medium">Active Bookings (Shown)</span>
                  <CalendarCheck className="h-4 w-4" />
                </div>
                <p className="mt-2 text-2xl font-bold text-slate-900">
                  {bookings.filter((b) => b.status === "PENDING" || b.status === "CONFIRMED" || b.status === "IN_PROGRESS").length}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-sm font-medium">Available Services</span>
                  <Package className="h-4 w-4" />
                </div>
                <p className="mt-2 text-2xl font-bold text-slate-900">{serviceCount}</p>
              </div>
            </div>

            <div className="mt-8">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-lg font-semibold text-slate-900">Recent Bookings</h2>
                <Link href="/bookings" className="text-sm font-medium text-slate-700 hover:underline">
                  View all
                </Link>
              </div>

              {bookings.length === 0 ? (
                <EmptyState
                  title="No bookings yet"
                  description="Browse our catalog and book your first service."
                  action={
                    <Link
                      href="/services"
                      className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
                    >
                      Browse Services
                    </Link>
                  }
                />
              ) : (
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                        <tr>
                          <th className="px-4 py-3">Service</th>
                          <th className="px-4 py-3">Scheduled</th>
                          <th className="px-4 py-3">Total</th>
                          <th className="px-4 py-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {bookings.map((b) => (
                          <tr key={b.id} className="hover:bg-slate-50">
                            <td className="px-4 py-3 font-medium text-slate-900">{b.service.name}</td>
                            <td className="px-4 py-3 text-slate-600">{new Date(b.scheduled_at).toLocaleString()}</td>
                            <td className="px-4 py-3 font-medium text-slate-900">${b.total_price}</td>
                            <td className="px-4 py-3">
                              <StatusBadge status={b.status} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </ProtectedRoute>
    </AppShell>
  );
}
