export type UserRole = "customer" | "admin";

export type BookingStatus = "PENDING" | "CONFIRMED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";

export interface User {
  id: number;
  email: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface Service {
  id: number;
  name: string;
  description: string;
  category: string;
  price: string;
  duration_minutes: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Booking {
  id: number;
  customer_id: number;
  service_id: number;
  scheduled_at: string;
  status: BookingStatus;
  notes: string | null;
  total_price: string;
  created_at: string;
  updated_at: string;
  service: {
    id: number;
    name: string;
    category: string;
    price: string;
    duration_minutes: number;
  };
  customer: {
    id: number;
    email: string;
    full_name: string;
  };
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export interface AdminStats {
  total_services: number;
  active_services: number;
  total_bookings: number;
  pending_bookings: number;
  confirmed_bookings: number;
  completed_bookings: number;
  total_customers: number;
  total_revenue: string;
}
