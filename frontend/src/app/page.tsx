"use client";

import Link from "next/link";
import { ArrowRight, CalendarCheck, ShieldCheck, Sparkles } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/context/AuthContext";

export default function HomePage() {
  const { user } = useAuth();

  return (
    <AppShell>
      <section className="mx-auto max-w-4xl py-12 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-200 px-3 py-1 text-xs font-semibold text-slate-700">
          <Sparkles className="h-3.5 w-3.5" />
          Service Booking &amp; Order Management
        </span>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl">
          Book trusted services in minutes
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base text-slate-600">
          Browse available services, schedule appointments at your preferred date and time, and track booking status from pending to completion.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/services"
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Browse Services
            <ArrowRight className="h-4 w-4" />
          </Link>
          {user ? (
            <Link
              href={user.role === "admin" ? "/admin" : "/dashboard"}
              className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
            >
              Go to Dashboard
            </Link>
          ) : (
            <Link
              href="/login"
              className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
            >
              Sign In
            </Link>
          )}
        </div>

        <div className="mt-14 grid gap-4 text-left sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <CalendarCheck className="h-6 w-6 text-slate-800" />
            <h2 className="mt-3 font-semibold text-slate-900">Easy Scheduling</h2>
            <p className="mt-1 text-sm text-slate-600">Pick a service, select a date and time, and track updates.</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <ShieldCheck className="h-6 w-6 text-slate-800" />
            <h2 className="mt-3 font-semibold text-slate-900">Role-Based Access</h2>
            <p className="mt-1 text-sm text-slate-600">Separate customer and administrator workflows protected with JWT.</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <Sparkles className="h-6 w-6 text-slate-800" />
            <h2 className="mt-3 font-semibold text-slate-900">Clear Lifecycle</h2>
            <p className="mt-1 text-sm text-slate-600">Enforced booking transitions from pending through completion.</p>
          </div>
        </div>
      </section>
    </AppShell>
  );
}
