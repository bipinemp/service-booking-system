"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarCheck, DollarSign, Package, Users } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ErrorAlert, LoadingState } from "@/components/FeedbackStates";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { StatusBadge } from "@/components/StatusBadge";
import { api, ApiError } from "@/lib/api";
import type { AdminStats, Booking } from "@/types";

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [recentBookings, setRecentBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([api.admin.stats(), api.admin.listBookings({ limit: 5 })])
      .then(([s, b]) => {
        setStats(s);
        setRecentBookings(b.items);
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : "Failed to load admin overview."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppShell>
      <ProtectedRoute allowedRoles={["admin"]}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Admin Dashboard</h1>
            <p className="text-sm text-slate-500">Monitor services, customer bookings, and revenue.</p>
          </div>
          <div className="flex gap-2">
            <Link href="/admin/services" className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
              Manage Services
            </Link>
            <Link href="/admin/bookings" className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800">
              Manage Bookings
            </Link>
          </div>
        </div>

        {loading ? (
          <LoadingState message="Loading admin metrics..." />
        ) : error ? (
          <div className="mt-6">
            <ErrorAlert message={error} />
          </div>
        ) : stats ? (
          <>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-sm font-medium">Total Bookings</span>
                  <CalendarCheck className="h-4 w-4" />
                </div>
                <p className="mt-2 text-2xl font-bold text-slate-900">{stats.total_bookings}</p>
                <p className="mt-1 text-xs text-slate-500">{stats.pending_bookings} pending review</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-sm font-medium">Services</span>
                  <Package className="h-4 w-4" />
                </div>
                <p className="mt-2 text-2xl font-bold text-slate-900">{stats.active_services} / {stats.total_services}</p>
                <p className="mt-1 text-xs text-slate-500">Active catalog items</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-sm font-medium">Customers</span>
                  <Users className="h-4 w-4" />
                </div>
                <p className="mt-2 text-2xl font-bold text-slate-900">{stats.total_customers}</p>
                <p className="mt-1 text-xs text-slate-500">Registered accounts</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-sm font-medium">Completed Revenue</span>
                  <DollarSign className="h-4 w-4" />
                </div>
                <p className="mt-2 text-2xl font-bold text-slate-900">${stats.total_revenue}</p>
                <p className="mt-1 text-xs text-slate-500">{stats.completed_bookings} completed orders</p>
              </div>
            </div>

            <div className="mt-8">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-lg font-semibold text-slate-900">Latest Customer Bookings</h2>
                <Link href="/admin/bookings" className="text-sm font-medium text-slate-700 hover:underline">
                  Manage all
                </Link>
              </div>
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Customer</th>
                        <th className="px-4 py-3">Service</th>
                        <th className="px-4 py-3">Scheduled</th>
                        <th className="px-4 py-3">Total</th>
                        <th className="px-4 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {recentBookings.map((b) => (
                        <tr key={b.id}>
                          <td className="px-4 py-3">
                            <p className="font-medium text-slate-900">{b.customer.full_name}</p>
                            <p className="text-xs text-slate-500">{b.customer.email}</p>
                          </td>
                          <td className="px-4 py-3 text-slate-700">{b.service.name}</td>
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
            </div>
          </>
        ) : null}
      </ProtectedRoute>
    </AppShell>
  );
}
