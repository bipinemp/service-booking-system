import type {
  AdminStats,
  AuthResponse,
  Booking,
  BookingStatus,
  PaginatedResponse,
  Service,
  User,
} from "@/types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";
const TOKEN_KEY = "sb_access_token";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (typeof window === "undefined") return;
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_URL}${path}`, { ...options, headers });
  const data = await res.json().catch(() => null);

  if (!res.ok) {
    const message = data?.detail || `Request failed (${res.status})`;
    throw new ApiError(message, res.status);
  }
  return data as T;
}

function toQuery(params: Record<string, string | number | boolean | undefined | null>): string {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      search.set(key, String(value));
    }
  });
  const str = search.toString();
  return str ? `?${str}` : "";
}

export const api = {
  auth: {
    register: (body: { email: string; full_name: string; password: string }) =>
      request<AuthResponse>("/auth/register", { method: "POST", body: JSON.stringify(body) }),
    login: (body: { email: string; password: string }) =>
      request<AuthResponse>("/auth/login", { method: "POST", body: JSON.stringify(body) }),
    me: () => request<User>("/auth/me"),
  },
  services: {
    list: (params: {
      search?: string;
      category?: string;
      active_only?: boolean;
      sort_by?: string;
      sort_order?: string;
      page?: number;
      limit?: number;
    } = {}) => request<PaginatedResponse<Service>>(`/services${toQuery(params)}`),
    get: (id: number) => request<Service>(`/services/${id}`),
    create: (body: {
      name: string;
      description: string;
      category: string;
      price: number;
      duration_minutes: number;
      is_active: boolean;
    }) => request<Service>("/services", { method: "POST", body: JSON.stringify(body) }),
    update: (
      id: number,
      body: Partial<{
        name: string;
        description: string;
        category: string;
        price: number;
        duration_minutes: number;
        is_active: boolean;
      }>,
    ) => request<Service>(`/services/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
    remove: (id: number) => request<{ detail: string; deactivated: boolean }>(`/services/${id}`, { method: "DELETE" }),
  },
  bookings: {
    create: (body: { service_id: number; scheduled_at: string; notes?: string }) =>
      request<Booking>("/bookings", { method: "POST", body: JSON.stringify(body) }),
    listMine: (params: { status?: string; page?: number; limit?: number } = {}) =>
      request<PaginatedResponse<Booking>>(`/bookings${toQuery(params)}`),
    get: (id: number) => request<Booking>(`/bookings/${id}`),
    cancel: (id: number) => request<Booking>(`/bookings/${id}/cancel`, { method: "POST" }),
  },
  admin: {
    listBookings: (params: {
      status?: string;
      date?: string;
      search?: string;
      page?: number;
      limit?: number;
    } = {}) => request<PaginatedResponse<Booking>>(`/admin/bookings${toQuery(params)}`),
    updateBookingStatus: (id: number, status: BookingStatus) =>
      request<Booking>(`/admin/bookings/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }),
    stats: () => request<AdminStats>("/admin/stats"),
    listUsers: (params: { page?: number; limit?: number } = {}) =>
      request<PaginatedResponse<User>>(`/users${toQuery(params)}`),
  },
};
