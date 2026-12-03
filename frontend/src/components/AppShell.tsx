"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { CalendarCheck, LayoutDashboard, LogOut, Menu, Package, PlusCircle, ShieldCheck, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const customerLinks = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/services", label: "Services", icon: Package },
    { href: "/bookings/new", label: "New Booking", icon: PlusCircle },
    { href: "/bookings", label: "My Bookings", icon: CalendarCheck },
  ];

  const adminLinks = [
    { href: "/admin", label: "Admin Overview", icon: ShieldCheck },
    { href: "/admin/services", label: "Manage Services", icon: Package },
    { href: "/admin/bookings", label: "Manage Bookings", icon: CalendarCheck },
    { href: "/services", label: "Public Catalog", icon: LayoutDashboard },
  ];

  const links = user?.role === "admin" ? adminLinks : customerLinks;

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <Link href={user ? (user.role === "admin" ? "/admin" : "/dashboard") : "/services"} className="text-lg font-bold tracking-tight text-slate-900">
              ServiceBook
            </Link>
            <nav className="hidden items-center gap-1 md:flex">
              {(user ? links : [{ href: "/services", label: "Services", icon: Package }]).map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
                      active ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="hidden items-center gap-3 md:flex">
            {user ? (
              <>
                <div className="text-right">
                  <p className="text-sm font-medium text-slate-900">{user.full_name}</p>
                  <p className="text-xs uppercase tracking-wide text-slate-500">{user.role}</p>
                </div>
                <button
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link href="/login" className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100">
                  Login
                </Link>
                <Link href="/register" className="rounded-lg bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-800">
                  Register
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen ? (
          <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
            <div className="flex flex-col gap-1">
              {(user ? links : [{ href: "/services", label: "Services", icon: Package }]).map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
              {user ? (
                <button
                  onClick={handleLogout}
                  className="mt-2 flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700"
                >
                  <LogOut className="h-4 w-4" />
                  Logout ({user.full_name})
                </button>
              ) : (
                <div className="mt-2 flex gap-2">
                  <Link href="/login" className="flex-1 rounded-lg border border-slate-300 py-2 text-center text-sm font-medium">
                    Login
                  </Link>
                  <Link href="/register" className="flex-1 rounded-lg bg-slate-900 py-2 text-center text-sm font-medium text-white">
                    Register
                  </Link>
                </div>
              )}
            </div>
          </div>
        ) : null}
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">{children}</main>
    </div>
  );
}
