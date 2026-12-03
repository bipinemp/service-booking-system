"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { LoadingState } from "@/components/FeedbackStates";
import type { UserRole } from "@/types";

export function ProtectedRoute({
  children,
  allowedRoles,
}: {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (allowedRoles && !allowedRoles.includes(user.role)) {
      router.replace(user.role === "admin" ? "/admin" : "/dashboard");
    }
  }, [user, loading, allowedRoles, router]);

  if (loading || !user) {
    return <LoadingState message="Checking session..." />;
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <LoadingState message="Redirecting..." />;
  }

  return <>{children}</>;
}
