/*
# Create the Barbearia Carlos Diniz booking platform

1. New tables
- `profiles`: customer identity fields and the server-controlled `role`.
- `services`: public service catalogue with prices, duration, category and replaceable photography.
- `plans`: public subscription plan catalogue.
- `business_hours`: weekly opening hours used by the booking function.
- `bookings`: customer appointments with server-created totals and payment state.
- `payments`: payment records visible only to the owner or an administrator.
- `expenses`: administrator-only business expenses.
- `business_settings`: administrator-managed public contact and media settings.

2. Security
- RLS is enabled on every new table.
- Customers can only read their own profile, bookings and payments.
- Services, plans and hours are publicly readable only where active.
- Administrators are recognized by the server-side `profiles.role` value and can manage all operational records.
- Customer and administrator writes that affect prices, ownership, availability or payment state go through SECURITY DEFINER functions with explicit authorization checks.
- New auth users automatically receive a customer profile without exposing a password or role control to the browser.

3. Important notes
- Booking creation validates service availability, opening hours and duplicate time slots in the database.
- The unique active-slot index prevents two reservations for the same date and time.
- The initial service and plan catalogue contains only the values supplied for this barbershop.
*/

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  role text NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  price numeric(10,2) NOT NULL CHECK (price >= 0),
  duration_minutes integer NOT NULL DEFAULT 45 CHECK (duration_minutes > 0),
  category text NOT NULL DEFAULT 'Masculino',
  image_url text NOT NULL DEFAULT '',
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  benefits jsonb NOT NULL DEFAULT '[]'::jsonb,
  price numeric(10,2) NOT NULL CHECK (price >= 0),
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.business_hours (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  weekday integer NOT NULL UNIQUE CHECK (weekday BETWEEN 0 AND 6),
  label text NOT NULL,
  open_time time,
  close_time time,
  closed boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  service_id uuid NOT NULL REFERENCES public.services(id) ON DELETE RESTRICT,
  booking_date date NOT NULL,
  booking_time time NOT NULL,
  total_amount numeric(10,2) NOT NULL CHECK (total_amount >= 0),
  payment_method text NOT NULL DEFAULT 'local' CHECK (payment_method IN ('local', 'pix')),
  payment_status text NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'cancelled', 'refunded')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  amount numeric(10,2) NOT NULL CHECK (amount >= 0),
  method text NOT NULL CHECK (method IN ('local', 'pix')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'cancelled', 'refunded')),
  provider_reference text,
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  description text NOT NULL,
  amount numeric(10,2) NOT NULL CHECK (amount >= 0),
  expense_date date NOT NULL DEFAULT current_date,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.business_settings (
  id boolean PRIMARY KEY DEFAULT true,
  hero_image_url text NOT NULL DEFAULT '',
  whatsapp text NOT NULL DEFAULT '',
  instagram text NOT NULL DEFAULT '',
  pix_key text NOT NULL DEFAULT '',
  address text NOT NULL DEFAULT 'Av. Domingos Damasceno Duarte, 732 — Trindade, São Gonçalo — RJ, 24456-422',
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS bookings_active_slot_idx
  ON public.bookings (booking_date, booking_time)
  WHERE status <> 'cancelled';
CREATE INDEX IF NOT EXISTS bookings_user_id_idx ON public.bookings (user_id, booking_date DESC);
CREATE INDEX IF NOT EXISTS bookings_date_idx ON public.bookings (booking_date, booking_time);
CREATE INDEX IF NOT EXISTS payments_user_id_idx ON public.payments (user_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''),
    COALESCE(NEW.email, '')
  )
  ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.create_booking(
  p_service_id uuid,
  p_booking_date date,
  p_booking_time time,
  p_payment_method text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_service public.services%ROWTYPE;
  v_hour public.business_hours%ROWTYPE;
  v_booking_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF p_booking_date < current_date THEN RAISE EXCEPTION 'Date unavailable'; END IF;
  IF p_payment_method NOT IN ('local', 'pix') THEN RAISE EXCEPTION 'Payment method unavailable'; END IF;

  SELECT * INTO v_service FROM public.services WHERE id = p_service_id AND active = true;
  IF NOT FOUND THEN RAISE EXCEPTION 'Service unavailable'; END IF;

  SELECT * INTO v_hour FROM public.business_hours WHERE weekday = EXTRACT(DOW FROM p_booking_date)::integer;
  IF NOT FOUND OR v_hour.closed OR v_hour.open_time IS NULL OR v_hour.close_time IS NULL
    OR p_booking_time < v_hour.open_time OR p_booking_time >= v_hour.close_time
  THEN RAISE EXCEPTION 'Time unavailable'; END IF;

  INSERT INTO public.bookings (user_id, service_id, booking_date, booking_time, total_amount, payment_method)
  VALUES (auth.uid(), v_service.id, p_booking_date, p_booking_time, v_service.price, p_payment_method)
  RETURNING id INTO v_booking_id;

  RETURN v_booking_id;
EXCEPTION
  WHEN unique_violation THEN
    RAISE EXCEPTION 'Time already booked';
END;
$$;

CREATE OR REPLACE FUNCTION public.cancel_booking(p_booking_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.bookings
  SET status = 'cancelled', payment_status = CASE WHEN payment_status = 'paid' THEN 'refunded' ELSE 'cancelled' END, updated_at = now()
  WHERE id = p_booking_id AND user_id = auth.uid() AND status IN ('pending', 'confirmed');
  IF NOT FOUND THEN RAISE EXCEPTION 'Booking cannot be cancelled'; END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_profile(p_full_name text, p_phone text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  UPDATE public.profiles
  SET full_name = left(trim(p_full_name), 120), phone = left(trim(p_phone), 40), updated_at = now()
  WHERE id = auth.uid();
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_update_booking(
  p_booking_id uuid,
  p_status text,
  p_payment_status text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Not authorized'; END IF;
  IF p_status NOT IN ('pending', 'confirmed', 'completed', 'cancelled') THEN RAISE EXCEPTION 'Invalid status'; END IF;
  IF p_payment_status NOT IN ('pending', 'paid', 'cancelled', 'refunded') THEN RAISE EXCEPTION 'Invalid payment status'; END IF;
  UPDATE public.bookings SET status = p_status, payment_status = p_payment_status, updated_at = now() WHERE id = p_booking_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_upsert_service(
  p_id uuid,
  p_name text,
  p_description text,
  p_price numeric,
  p_duration_minutes integer,
  p_category text,
  p_image_url text,
  p_active boolean
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_id uuid;
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Not authorized'; END IF;
  IF p_name IS NULL OR length(trim(p_name)) = 0 OR p_price < 0 OR p_duration_minutes <= 0 THEN RAISE EXCEPTION 'Invalid service'; END IF;
  IF p_id IS NULL THEN
    INSERT INTO public.services (name, description, price, duration_minutes, category, image_url, active)
    VALUES (left(trim(p_name), 100), left(trim(p_description), 500), p_price, p_duration_minutes, left(trim(p_category), 60), p_image_url, p_active)
    RETURNING id INTO v_id;
  ELSE
    UPDATE public.services SET name = left(trim(p_name), 100), description = left(trim(p_description), 500), price = p_price, duration_minutes = p_duration_minutes, category = left(trim(p_category), 60), image_url = p_image_url, active = p_active, updated_at = now() WHERE id = p_id RETURNING id INTO v_id;
  END IF;
  RETURN v_id;
END;
$$;

INSERT INTO public.services (name, description, price, duration_minutes, category, image_url)
SELECT * FROM (VALUES
  ('Cabelo', 'Corte masculino moderno e personalizado.', 40.00::numeric, 45, 'Masculino', 'https://images.pexels.com/photos/12074386/pexels-photo-12074386.jpeg?auto=compress&cs=tinysrgb&w=900'),
  ('Barba', 'Modelagem e acabamento impecável.', 35.00::numeric, 35, 'Barba', 'https://images.pexels.com/photos/4625629/pexels-photo-4625629.jpeg?auto=compress&cs=tinysrgb&w=900'),
  ('Pezinho', 'Acabamento rápido para manter o corte em dia.', 10.00::numeric, 15, 'Acabamentos', 'https://images.pexels.com/photos/6487888/pexels-photo-6487888.jpeg?auto=compress&cs=tinysrgb&w=900'),
  ('Sobrancelha', 'Desenho e limpeza com precisão.', 10.00::numeric, 15, 'Acabamentos', 'https://images.pexels.com/photos/3037244/pexels-photo-3037244.jpeg?auto=compress&cs=tinysrgb&w=900'),
  ('Cabelo + Barba', 'O ritual completo Carlos Diniz.', 60.00::numeric, 75, 'Masculino', 'https://images.pexels.com/photos/39559306/pexels-photo-39559306.jpeg?auto=compress&cs=tinysrgb&w=900'),
  ('Cabelo + Platinado', 'Transformação completa com acabamento premium.', 120.00::numeric, 150, 'Platinado e Luzes', 'https://images.pexels.com/photos/5970246/pexels-photo-5970246.jpeg?auto=compress&cs=tinysrgb&w=900'),
  ('Cabelo + Luzes', 'Iluminação personalizada para seu estilo.', 100.00::numeric, 135, 'Platinado e Luzes', 'https://images.pexels.com/photos/3037244/pexels-photo-3037244.jpeg?auto=compress&cs=tinysrgb&w=900'),
  ('Progressiva + Corte', 'Alinhamento, cuidado e corte em um só atendimento.', 150.00::numeric, 180, 'Masculino', 'https://images.pexels.com/photos/5970246/pexels-photo-5970246.jpeg?auto=compress&cs=tinysrgb&w=900')
) AS seed(name, description, price, duration_minutes, category, image_url)
WHERE NOT EXISTS (SELECT 1 FROM public.services);

INSERT INTO public.plans (name, description, benefits, price)
SELECT 'Plano Econômico', 'Seu estilo sempre em dia.', '["Corte — R$ 75,00", "Barba — R$ 75,00", "Corte + Barba — R$ 120,00"]'::jsonb, 120.00
WHERE NOT EXISTS (SELECT 1 FROM public.plans);

INSERT INTO public.business_hours (weekday, label, open_time, close_time, closed)
VALUES
  (0, 'Domingo', '08:00', '12:00', false),
  (1, 'Segunda', NULL, NULL, true),
  (2, 'Terça', '09:00', '20:00', false),
  (3, 'Quarta', '09:00', '18:00', false),
  (4, 'Quinta', '09:00', '20:00', false),
  (5, 'Sexta', '08:00', '20:00', false),
  (6, 'Sábado', '08:00', '19:00', false)
ON CONFLICT (weekday) DO NOTHING;

INSERT INTO public.business_settings (id)
VALUES (true)
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_hours ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_settings ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.profiles, public.bookings, public.payments TO authenticated;
GRANT SELECT ON public.services, public.plans, public.business_hours, public.business_settings TO anon, authenticated;
GRANT SELECT ON public.expenses TO authenticated;
GRANT UPDATE (full_name, phone) ON public.profiles TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_booking(uuid, date, time, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_booking(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_profile(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_update_booking(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_upsert_service(uuid, text, text, numeric, integer, text, text, boolean) TO authenticated;
REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

DROP POLICY IF EXISTS "Customers read own profile" ON public.profiles;
CREATE POLICY "Customers read own profile" ON public.profiles FOR SELECT TO authenticated USING (id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS "Customers update own profile" ON public.profiles;
CREATE POLICY "Customers update own profile" ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());

DROP POLICY IF EXISTS "Public read active services" ON public.services;
CREATE POLICY "Public read active services" ON public.services FOR SELECT TO anon, authenticated USING (active OR public.is_admin());
DROP POLICY IF EXISTS "Admins insert services" ON public.services;
CREATE POLICY "Admins insert services" ON public.services FOR INSERT TO authenticated WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Admins update services" ON public.services;
CREATE POLICY "Admins update services" ON public.services FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Admins delete services" ON public.services;
CREATE POLICY "Admins delete services" ON public.services FOR DELETE TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Public read active plans" ON public.plans;
CREATE POLICY "Public read active plans" ON public.plans FOR SELECT TO anon, authenticated USING (active OR public.is_admin());
DROP POLICY IF EXISTS "Public read hours" ON public.business_hours;
CREATE POLICY "Public read hours" ON public.business_hours FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Admin manage hours" ON public.business_hours;
CREATE POLICY "Admin manage hours" ON public.business_hours FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Customers read own bookings" ON public.bookings;
CREATE POLICY "Customers read own bookings" ON public.bookings FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS "Admins update bookings" ON public.bookings;
CREATE POLICY "Admins update bookings" ON public.bookings FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Customers read own payments" ON public.payments;
CREATE POLICY "Customers read own payments" ON public.payments FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS "Admins manage payments" ON public.payments;
CREATE POLICY "Admins manage payments" ON public.payments FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins read expenses" ON public.expenses;
CREATE POLICY "Admins read expenses" ON public.expenses FOR SELECT TO authenticated USING (public.is_admin());
DROP POLICY IF EXISTS "Admins insert expenses" ON public.expenses;
CREATE POLICY "Admins insert expenses" ON public.expenses FOR INSERT TO authenticated WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Admins update expenses" ON public.expenses;
CREATE POLICY "Admins update expenses" ON public.expenses FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Admins delete expenses" ON public.expenses;
CREATE POLICY "Admins delete expenses" ON public.expenses FOR DELETE TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Public read settings" ON public.business_settings;
CREATE POLICY "Public read settings" ON public.business_settings FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Admins update settings" ON public.business_settings;
CREATE POLICY "Admins update settings" ON public.business_settings FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
