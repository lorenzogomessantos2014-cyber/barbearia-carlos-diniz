export type Role = 'customer' | 'admin';

export interface Profile {
  id: string;
  full_name: string;
  phone: string;
  email: string;
  role: Role;
}

export interface Service {
  id: string;
  name: string;
  description: string;
  price: number;
  duration_minutes: number;
  category: string;
  image_url: string;
  active: boolean;
}

export interface Booking {
  id: string;
  user_id: string;
  service_id: string;
  booking_date: string;
  booking_time: string;
  total_amount: number;
  payment_method: 'local' | 'pix';
  payment_status: 'pending' | 'paid' | 'cancelled' | 'refunded';
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  services?: Service;
}

export interface BusinessHour {
  weekday: number;
  label: string;
  open_time: string | null;
  close_time: string | null;
  closed: boolean;
}
