-- ==========================================
-- VIRIDIANNEXUS SUPABASE SETUP SCRIPT
-- ==========================================
-- Run this entire script in the Supabase SQL Editor to set up 
-- all tables, policies, and triggers required by the application.

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==========================================
-- 1. SCHEMA DEFINITIONS
-- ==========================================

CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT,
  email TEXT,
  phone TEXT DEFAULT '',
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin', 'super_admin')),
  is_banned BOOLEAN NOT NULL DEFAULT false,
  referral_code TEXT UNIQUE,
  avatar TEXT,
  nid_type TEXT,
  nid TEXT,
  address TEXT,
  emergency_phone TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  last_login_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.properties (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  location TEXT,
  price TEXT,
  status TEXT DEFAULT 'Ready',
  property_type TEXT[] DEFAULT '{}',
  beds INTEGER DEFAULT 0,
  baths INTEGER DEFAULT 0,
  sqft TEXT,
  building_type TEXT,
  units_per_floor TEXT,
  total_units TEXT,
  land_area TEXT,
  architect TEXT,
  parking_available TEXT,
  parking_price TEXT,
  show_unit_price BOOLEAN NOT NULL DEFAULT false,
  show_parking_price BOOLEAN NOT NULL DEFAULT false,
  passenger_lifts TEXT,
  front_road_size TEXT,
  total_share TEXT,
  landmarks TEXT,
  google_map_link TEXT,
  completion_date TEXT,
  overview TEXT,
  brochure_url TEXT,
  amenities TEXT[] DEFAULT '{}',
  custom_amenities JSONB DEFAULT '[]',
  available_units JSONB DEFAULT '[]',
  inventory JSONB DEFAULT '[]',
  parking_inventory JSONB DEFAULT '[]',
  milestones JSONB DEFAULT '[]',
  images JSONB DEFAULT '{"hero":"","map":"","floorPlan":"","video":"","gallery":[]}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.bookings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  property_id TEXT REFERENCES public.properties(id) ON DELETE SET NULL,
  property_name TEXT,
  client_name TEXT,
  client_email TEXT,
  client_phone TEXT,
  client_nid TEXT,
  client_address TEXT,
  linked_user_id UUID REFERENCES public.profiles(id),
  property_location TEXT,
  inventory_id TEXT,
  unit_number TEXT,
  unit_type TEXT,
  floor_number TEXT,
  parking_slot TEXT,
  parking_spot_ids JSONB DEFAULT '[]',
  parking_included TEXT,
  parking_price NUMERIC DEFAULT 0,
  total_price NUMERIC DEFAULT 0,
  total_paid NUMERIC DEFAULT 0,
  balance_due NUMERIC DEFAULT 0,
  down_payment_amount NUMERIC DEFAULT 0,
  stage TEXT DEFAULT 'EOI',
  status TEXT DEFAULT 'Active',
  agreement_date DATE,
  handover_date DATE,
  notes TEXT,
  internal_notes TEXT,
  installment_plan TEXT,
  booking_ref TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES public.profiles(id),
  last_updated_by UUID REFERENCES public.profiles(id)
);

CREATE TABLE public.booking_payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  installment_number INTEGER,
  scheduled_amount NUMERIC DEFAULT 0,
  received_amount NUMERIC DEFAULT 0,
  status TEXT DEFAULT 'Pending',
  due_date DATE,
  paid_date DATE,
  payment_mode TEXT,
  recorded_by UUID REFERENCES public.profiles(id),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.booking_activity_log (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  type TEXT,
  message TEXT,
  actor_id UUID REFERENCES public.profiles(id),
  actor_name TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.booking_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  property_id TEXT REFERENCES public.properties(id) ON DELETE SET NULL,
  property_name TEXT,
  linked_user_id UUID REFERENCES public.profiles(id),
  client_name TEXT,
  client_email TEXT,
  client_phone TEXT,
  unit_type TEXT,
  message TEXT,
  status TEXT DEFAULT 'Pending',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.inquiries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT,
  email TEXT,
  phone TEXT,
  inquiry_type TEXT,
  message TEXT,
  property_name TEXT,
  source TEXT DEFAULT 'Contact Form',
  status TEXT DEFAULT 'Unread',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.newsletter_subscribers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT UNIQUE NOT NULL,
  status TEXT DEFAULT 'Active',
  subscribed_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.wishlist (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  property_id TEXT NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  property_name TEXT,
  location TEXT,
  price TEXT,
  added_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, property_id)
);

CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type TEXT,
  message TEXT,
  read BOOLEAN DEFAULT false,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL DEFAULT '{}'
);

INSERT INTO public.settings (key, value) VALUES
  ('site', '{"facebookUrl":"","youtubeUrl":"","linkedinUrl":"","whatsappNumber":""}'),
  ('property_types', '{"types":["Apartment","Penthouse","Luxury Apartment","Duplex","Smart Home","Villa","Townhouse","Commercial"]}')
ON CONFLICT (key) DO NOTHING;


-- ==========================================
-- 2. ROW LEVEL SECURITY (RLS) POLICIES
-- ==========================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_activity_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.newsletter_subscribers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlist ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_session_valid()
RETURNS BOOLEAN AS $$
DECLARE
  v_uid UUID;
  v_session_id_text TEXT;
  v_session_id UUID;
  v_role TEXT;
  v_created_at TIMESTAMPTZ;
  v_not_after TIMESTAMPTZ;
  v_max_age INTERVAL;
BEGIN
  v_uid := auth.uid();
  IF v_uid IS NULL THEN
    RETURN FALSE;
  END IF;

  v_session_id_text := NULLIF(BTRIM(COALESCE(auth.jwt() ->> 'session_id', '')), '');
  IF v_session_id_text IS NULL THEN
    RETURN FALSE;
  END IF;

  BEGIN
    v_session_id := v_session_id_text::uuid;
  EXCEPTION WHEN invalid_text_representation THEN
    RETURN FALSE;
  END;

  SELECT role INTO v_role
  FROM public.profiles
  WHERE id = v_uid AND COALESCE(is_banned, false) = false;

  IF v_role IS NULL THEN
    RETURN FALSE;
  END IF;

  SELECT s.created_at, s.not_after
  INTO v_created_at, v_not_after
  FROM auth.sessions s
  WHERE s.id = v_session_id
    AND s.user_id = v_uid;

  IF v_created_at IS NULL THEN
    RETURN FALSE;
  END IF;

  IF v_not_after IS NOT NULL AND v_not_after <= NOW() THEN
    RETURN FALSE;
  END IF;

  v_max_age := CASE
    WHEN v_role IN ('admin', 'super_admin') THEN INTERVAL '24 hours'
    ELSE INTERVAL '14 days'
  END;

  IF v_created_at <= NOW() - v_max_age THEN
    RETURN FALSE;
  END IF;

  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public, auth;

CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS TEXT AS $$
  SELECT role
  FROM public.profiles
  WHERE id = auth.uid()
    AND COALESCE(is_banned, false) = false
    AND public.is_session_valid();
$$ LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
  SELECT public.get_user_role() IN ('admin', 'super_admin');
$$ LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN AS $$
  SELECT public.get_user_role() = 'super_admin';
$$ LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public;

-- profiles
DROP POLICY IF EXISTS "profiles_select" ON public.profiles;
CREATE POLICY "profiles_select" ON public.profiles FOR SELECT USING ((auth.uid() = id AND public.is_session_valid()) OR is_admin());
DROP POLICY IF EXISTS "profiles_insert" ON public.profiles;
CREATE POLICY "profiles_insert" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id AND role = 'user' AND COALESCE(is_banned, false) = false AND public.is_session_valid());
DROP POLICY IF EXISTS "profiles_update" ON public.profiles;
CREATE POLICY "profiles_update" ON public.profiles
  FOR UPDATE USING ((auth.uid() = id AND public.is_session_valid()) OR is_super_admin())
  WITH CHECK ((auth.uid() = id AND public.is_session_valid()) OR is_super_admin());
DROP POLICY IF EXISTS "profiles_delete" ON public.profiles;
CREATE POLICY "profiles_delete" ON public.profiles FOR DELETE USING (is_super_admin());

-- Prevent non-super-admins from escalating their own role or unbanning themselves
CREATE OR REPLACE FUNCTION public.protect_profile_privileged_fields()
RETURNS TRIGGER AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_super_admin() THEN
    IF NEW.role IS DISTINCT FROM OLD.role OR NEW.is_banned IS DISTINCT FROM OLD.is_banned THEN
      RAISE EXCEPTION 'Insufficient privileges to modify role or ban status';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS protect_profile_privileged_fields_trigger ON public.profiles;
CREATE TRIGGER protect_profile_privileged_fields_trigger
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_privileged_fields();

-- properties (public read, admin write)
DROP POLICY IF EXISTS "properties_select" ON public.properties;
CREATE POLICY "properties_select" ON public.properties FOR SELECT USING (true);
DROP POLICY IF EXISTS "properties_insert" ON public.properties;
CREATE POLICY "properties_insert" ON public.properties FOR INSERT WITH CHECK (is_admin());
DROP POLICY IF EXISTS "properties_update" ON public.properties;
CREATE POLICY "properties_update" ON public.properties FOR UPDATE USING (is_admin());
DROP POLICY IF EXISTS "properties_delete" ON public.properties;
CREATE POLICY "properties_delete" ON public.properties FOR DELETE USING (is_admin());

-- bookings (admin full, linked user read)
DROP POLICY IF EXISTS "bookings_select" ON public.bookings;
CREATE POLICY "bookings_select" ON public.bookings
  FOR SELECT USING (is_admin() OR (auth.uid() IS NOT NULL AND linked_user_id = auth.uid() AND public.is_session_valid()));
DROP POLICY IF EXISTS "bookings_write" ON public.bookings;
CREATE POLICY "bookings_write" ON public.bookings FOR ALL USING (is_admin());

-- booking_payments
DROP POLICY IF EXISTS "booking_payments_select" ON public.booking_payments;
CREATE POLICY "booking_payments_select" ON public.booking_payments
  FOR SELECT USING (is_admin() OR (auth.uid() IS NOT NULL AND public.is_session_valid() AND EXISTS (
    SELECT 1 FROM public.bookings b WHERE b.id = booking_id AND b.linked_user_id = auth.uid()
  )));
DROP POLICY IF EXISTS "booking_payments_write" ON public.booking_payments;
CREATE POLICY "booking_payments_write" ON public.booking_payments FOR ALL USING (is_admin());

-- booking_activity_log (admin only)
DROP POLICY IF EXISTS "activity_log_all" ON public.booking_activity_log;
CREATE POLICY "activity_log_all" ON public.booking_activity_log FOR ALL USING (is_admin());

-- booking_requests
DROP POLICY IF EXISTS "booking_requests_insert" ON public.booking_requests;
CREATE POLICY "booking_requests_insert" ON public.booking_requests FOR INSERT WITH CHECK (NOT public.is_admin());
DROP POLICY IF EXISTS "booking_requests_select" ON public.booking_requests;
CREATE POLICY "booking_requests_select" ON public.booking_requests
  FOR SELECT USING (is_admin() OR (auth.uid() IS NOT NULL AND linked_user_id = auth.uid() AND public.is_session_valid()));
DROP POLICY IF EXISTS "booking_requests_admin" ON public.booking_requests;
CREATE POLICY "booking_requests_admin" ON public.booking_requests FOR ALL USING (is_admin());

-- inquiries
DROP POLICY IF EXISTS "inquiries_insert" ON public.inquiries;
CREATE POLICY "inquiries_insert" ON public.inquiries FOR INSERT WITH CHECK (true);
DROP POLICY IF EXISTS "inquiries_admin" ON public.inquiries;
CREATE POLICY "inquiries_admin" ON public.inquiries FOR ALL USING (is_admin());

-- newsletter_subscribers
DROP POLICY IF EXISTS "newsletter_insert" ON public.newsletter_subscribers;
CREATE POLICY "newsletter_insert" ON public.newsletter_subscribers FOR INSERT WITH CHECK (true);
DROP POLICY IF EXISTS "newsletter_admin" ON public.newsletter_subscribers;
CREATE POLICY "newsletter_admin" ON public.newsletter_subscribers FOR ALL USING (is_admin());

-- wishlist (self only)
DROP POLICY IF EXISTS "wishlist_select" ON public.wishlist;
CREATE POLICY "wishlist_select" ON public.wishlist FOR SELECT USING (auth.uid() = user_id AND public.is_session_valid());
DROP POLICY IF EXISTS "wishlist_insert" ON public.wishlist;
CREATE POLICY "wishlist_insert" ON public.wishlist FOR INSERT WITH CHECK (auth.uid() = user_id AND public.is_session_valid());
DROP POLICY IF EXISTS "wishlist_delete" ON public.wishlist;
CREATE POLICY "wishlist_delete" ON public.wishlist FOR DELETE USING (auth.uid() = user_id AND public.is_session_valid());

-- notifications
DROP POLICY IF EXISTS "notifications_select" ON public.notifications;
CREATE POLICY "notifications_select" ON public.notifications FOR SELECT USING (auth.uid() = user_id AND public.is_session_valid());
DROP POLICY IF EXISTS "notifications_update" ON public.notifications;
CREATE POLICY "notifications_update" ON public.notifications FOR UPDATE USING (auth.uid() = user_id AND public.is_session_valid());
DROP POLICY IF EXISTS "notifications_delete" ON public.notifications;
CREATE POLICY "notifications_delete" ON public.notifications FOR DELETE USING (auth.uid() = user_id AND public.is_session_valid());
DROP POLICY IF EXISTS "notifications_insert" ON public.notifications;
CREATE POLICY "notifications_insert" ON public.notifications FOR INSERT WITH CHECK (is_admin());

-- settings (public read, admin write)
DROP POLICY IF EXISTS "settings_select" ON public.settings;
CREATE POLICY "settings_select" ON public.settings FOR SELECT USING (true);
DROP POLICY IF EXISTS "settings_write" ON public.settings;
CREATE POLICY "settings_write" ON public.settings FOR ALL USING (is_admin());


-- ==========================================
-- 3. TRIGGERS & RPC FUNCTIONS
-- ==========================================

-- Trigger to create profile when auth.users row is inserted
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  random_referral TEXT;
BEGIN
  random_referral := 'VN-' || UPPER(SUBSTRING(MD5(RANDOM()::TEXT), 1, 6));
  INSERT INTO public.profiles (id, email, display_name, phone, role, is_banned, referral_code, created_at, last_login_at)
  VALUES (
    NEW.id, NEW.email, NEW.raw_user_meta_data->>'display_name',
    COALESCE(NEW.raw_user_meta_data->>'phone', ''), 'user', false,
    random_referral, NOW(), NOW()
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Atomic operations for admin panel
CREATE OR REPLACE FUNCTION public.release_parking_slot(
  p_booking_id UUID, p_parking_slot TEXT, p_property_id TEXT, p_actor_id UUID, p_actor_name TEXT
)
RETURNS void AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Admin privileges required';
  END IF;
  UPDATE public.bookings SET parking_slot = NULL, parking_price = 0, updated_at = NOW() WHERE id = p_booking_id;
  UPDATE public.properties
  SET parking_inventory = (
    SELECT jsonb_agg(
      CASE WHEN item->>'slotName' = p_parking_slot THEN jsonb_set(item, '{status}', '"Available"') ELSE item END
    ) FROM jsonb_array_elements(parking_inventory) AS item
  )
  WHERE id = p_property_id;
  INSERT INTO public.booking_activity_log (booking_id, type, message, actor_id, actor_name)
  VALUES (p_booking_id, 'parking_released', 'Parking slot released: ' || p_parking_slot, p_actor_id, p_actor_name);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.add_parking_slot(
  p_booking_id UUID, p_parking_slot TEXT, p_parking_price NUMERIC, p_property_id TEXT, p_actor_id UUID, p_actor_name TEXT
)
RETURNS void AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Admin privileges required';
  END IF;
  UPDATE public.bookings SET parking_slot = p_parking_slot, parking_price = p_parking_price, updated_at = NOW() WHERE id = p_booking_id;
  UPDATE public.properties
  SET parking_inventory = (
    SELECT jsonb_agg(
      CASE WHEN item->>'slotName' = p_parking_slot THEN jsonb_set(item, '{status}', '"Reserved"') ELSE item END
    ) FROM jsonb_array_elements(parking_inventory) AS item
  )
  WHERE id = p_property_id;
  INSERT INTO public.booking_activity_log (booking_id, type, message, actor_id, actor_name)
  VALUES (p_booking_id, 'parking_added', 'Added parking slot: ' || p_parking_slot, p_actor_id, p_actor_name);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.change_parking_slot(
  p_booking_id UUID, p_old_slot TEXT, p_new_slot TEXT, p_new_price NUMERIC, p_property_id TEXT, p_actor_id UUID, p_actor_name TEXT
)
RETURNS void AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Admin privileges required';
  END IF;
  UPDATE public.bookings SET parking_slot = p_new_slot, parking_price = p_new_price, updated_at = NOW() WHERE id = p_booking_id;
  UPDATE public.properties
  SET parking_inventory = (
    SELECT jsonb_agg(
      CASE 
        WHEN item->>'slotName' = p_old_slot THEN jsonb_set(item, '{status}', '"Available"')
        WHEN item->>'slotName' = p_new_slot THEN jsonb_set(item, '{status}', '"Reserved"')
        ELSE item 
      END
    ) FROM jsonb_array_elements(parking_inventory) AS item
  )
  WHERE id = p_property_id;
  INSERT INTO public.booking_activity_log (booking_id, type, message, actor_id, actor_name)
  VALUES (p_booking_id, 'parking_changed', 'Changed parking from ' || p_old_slot || ' to ' || p_new_slot, p_actor_id, p_actor_name);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Strict Booking Allocation Exclusivity (Unit ID, Floor/Unit Label & Parking Spot IDs)
DROP INDEX IF EXISTS bookings_unique_active_inventory_idx;
CREATE UNIQUE INDEX bookings_unique_active_inventory_idx
  ON public.bookings (property_id, inventory_id)
  WHERE COALESCE(status, 'Active') <> 'Cancelled'
    AND property_id IS NOT NULL
    AND inventory_id IS NOT NULL
    AND BTRIM(inventory_id) <> '';

DROP INDEX IF EXISTS bookings_unique_active_unit_number_idx;
CREATE UNIQUE INDEX bookings_unique_active_unit_number_idx
  ON public.bookings (property_id, LOWER(REGEXP_REPLACE(BTRIM(unit_number), '\s+', ' ', 'g')))
  WHERE COALESCE(status, 'Active') <> 'Cancelled'
    AND property_id IS NOT NULL
    AND unit_number IS NOT NULL
    AND BTRIM(unit_number) <> ''
    AND UPPER(BTRIM(unit_number)) NOT IN ('TBD', 'UNASSIGNED', 'N/A');

CREATE OR REPLACE FUNCTION public.enforce_booking_asset_exclusivity()
RETURNS TRIGGER AS $$
DECLARE
  v_unit_norm TEXT;
  v_conflict_ref TEXT;
  v_conflict_spot TEXT;
BEGIN
  IF COALESCE(NEW.status, 'Active') = 'Cancelled' OR NEW.property_id IS NULL THEN
    RETURN NEW;
  END IF;

  -- Serialize concurrent allocation mutations per property inside this transaction
  PERFORM pg_advisory_xact_lock(hashtext(NEW.property_id));

  IF NULLIF(BTRIM(COALESCE(NEW.inventory_id, '')), '') IS NOT NULL THEN
    SELECT b.booking_ref
    INTO v_conflict_ref
    FROM public.bookings b
    WHERE b.id <> NEW.id
      AND b.property_id = NEW.property_id
      AND COALESCE(b.status, 'Active') <> 'Cancelled'
      AND b.inventory_id = NEW.inventory_id
    LIMIT 1;

    IF FOUND THEN
      RAISE EXCEPTION 'Unit (%) is already locked by active booking %.', NEW.inventory_id, COALESCE(v_conflict_ref, 'existing booking')
        USING ERRCODE = 'unique_violation';
    END IF;
  END IF;

  v_unit_norm := NULLIF(LOWER(REGEXP_REPLACE(BTRIM(COALESCE(NEW.unit_number, '')), '\s+', ' ', 'g')), '');
  IF v_unit_norm IS NOT NULL AND v_unit_norm NOT IN ('tbd', 'unassigned', 'n/a') THEN
    SELECT b.booking_ref
    INTO v_conflict_ref
    FROM public.bookings b
    WHERE b.id <> NEW.id
      AND b.property_id = NEW.property_id
      AND COALESCE(b.status, 'Active') <> 'Cancelled'
      AND LOWER(REGEXP_REPLACE(BTRIM(COALESCE(b.unit_number, '')), '\s+', ' ', 'g')) = v_unit_norm
    LIMIT 1;

    IF FOUND THEN
      RAISE EXCEPTION 'Floor/Unit (%) is already locked by active booking %.', NEW.unit_number, COALESCE(v_conflict_ref, 'existing booking')
        USING ERRCODE = 'unique_violation';
    END IF;
  END IF;

  IF NEW.parking_spot_ids IS NOT NULL AND jsonb_typeof(NEW.parking_spot_ids) = 'array' THEN
    IF EXISTS (
      SELECT 1
      FROM jsonb_array_elements_text(NEW.parking_spot_ids) AS spot(val)
      WHERE BTRIM(spot.val) <> ''
      GROUP BY BTRIM(spot.val)
      HAVING COUNT(*) > 1
    ) THEN
      RAISE EXCEPTION 'Duplicate parking spot IDs cannot be assigned within the same booking.'
        USING ERRCODE = 'unique_violation';
    END IF;

    SELECT b.booking_ref, BTRIM(s_other.val)
    INTO v_conflict_ref, v_conflict_spot
    FROM public.bookings b
    CROSS JOIN LATERAL jsonb_array_elements_text(
      CASE
        WHEN b.parking_spot_ids IS NOT NULL AND jsonb_typeof(b.parking_spot_ids) = 'array'
        THEN b.parking_spot_ids
        ELSE '[]'::jsonb
      END
    ) AS s_other(val)
    WHERE b.id <> NEW.id
      AND b.property_id = NEW.property_id
      AND COALESCE(b.status, 'Active') <> 'Cancelled'
      AND BTRIM(s_other.val) <> ''
      AND BTRIM(s_other.val) IN (
        SELECT BTRIM(s_new.val)
        FROM jsonb_array_elements_text(NEW.parking_spot_ids) AS s_new(val)
        WHERE BTRIM(s_new.val) <> ''
      )
    LIMIT 1;

    IF v_conflict_spot IS NOT NULL THEN
      RAISE EXCEPTION 'Parking spot (%) is already assigned to active booking %.', v_conflict_spot, COALESCE(v_conflict_ref, 'existing booking')
        USING ERRCODE = 'unique_violation';
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

DROP TRIGGER IF EXISTS trg_enforce_booking_asset_exclusivity ON public.bookings;
CREATE TRIGGER trg_enforce_booking_asset_exclusivity
  BEFORE INSERT OR UPDATE ON public.bookings
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_booking_asset_exclusivity();

-- Block bookings and booking requests created by or for Admin / Super Admin accounts
CREATE OR REPLACE FUNCTION public.enforce_booking_client_eligibility()
RETURNS TRIGGER AS $$
DECLARE
  v_actor_uid UUID;
  v_actor_role TEXT;
  v_target_role TEXT;
  v_email_norm TEXT;
  v_old_email_norm TEXT;
  v_should_check_target BOOLEAN;
BEGIN
  IF TG_TABLE_NAME = 'booking_requests' AND TG_OP = 'INSERT' THEN
    v_actor_uid := auth.uid();
    IF v_actor_uid IS NOT NULL THEN
      SELECT LOWER(BTRIM(COALESCE(role, '')))
      INTO v_actor_role
      FROM public.profiles
      WHERE id = v_actor_uid;

      IF v_actor_role IN ('admin', 'super_admin') THEN
        RAISE EXCEPTION 'Admin and Super Admin accounts cannot create bookings for themselves.'
          USING ERRCODE = 'check_violation';
      END IF;
    END IF;
  END IF;

  v_email_norm := LOWER(BTRIM(COALESCE(NEW.client_email, '')));
  v_old_email_norm := CASE WHEN TG_OP = 'UPDATE' THEN LOWER(BTRIM(COALESCE(OLD.client_email, ''))) ELSE '' END;
  v_should_check_target :=
    TG_OP = 'INSERT'
    OR (NEW.linked_user_id IS DISTINCT FROM OLD.linked_user_id)
    OR (v_email_norm IS DISTINCT FROM v_old_email_norm);

  IF NOT v_should_check_target THEN
    RETURN NEW;
  END IF;

  IF NEW.linked_user_id IS NOT NULL THEN
    SELECT LOWER(BTRIM(COALESCE(role, '')))
    INTO v_target_role
    FROM public.profiles
    WHERE id = NEW.linked_user_id;

    IF v_target_role IN ('admin', 'super_admin') THEN
      RAISE EXCEPTION 'Bookings cannot be created for Admin or Super Admin accounts.'
        USING ERRCODE = 'check_violation';
    END IF;
  END IF;

  IF v_email_norm <> '' THEN
    IF EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE LOWER(BTRIM(COALESCE(p.email, ''))) = v_email_norm
        AND LOWER(BTRIM(COALESCE(p.role, ''))) IN ('admin', 'super_admin')
    ) THEN
      RAISE EXCEPTION 'Bookings cannot be created for Admin or Super Admin accounts.'
        USING ERRCODE = 'check_violation';
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_enforce_booking_client_eligibility ON public.bookings;
CREATE TRIGGER trg_enforce_booking_client_eligibility
  BEFORE INSERT OR UPDATE ON public.bookings
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_booking_client_eligibility();

DROP TRIGGER IF EXISTS trg_enforce_booking_request_client_eligibility ON public.booking_requests;
CREATE TRIGGER trg_enforce_booking_request_client_eligibility
  BEFORE INSERT OR UPDATE ON public.booking_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_booking_client_eligibility();

-- Guard property deletion when active bookings or pending requests exist,
-- and safely detach historical cancelled/processed references atomically.
CREATE OR REPLACE FUNCTION public.guard_property_deletion()
RETURNS TRIGGER AS $$
DECLARE
  v_active_count INTEGER;
  v_pending_req_count INTEGER;
BEGIN
  SELECT COUNT(*)
  INTO v_active_count
  FROM public.bookings b
  WHERE b.property_id = OLD.id
    AND COALESCE(b.status, 'Active') <> 'Cancelled';

  IF v_active_count > 0 THEN
    RAISE EXCEPTION 'Cannot delete property (%): % active booking(s) still reference it.', OLD.id, v_active_count
      USING ERRCODE = 'restrict_violation';
  END IF;

  SELECT COUNT(*)
  INTO v_pending_req_count
  FROM public.booking_requests br
  WHERE br.property_id = OLD.id
    AND LOWER(COALESCE(NULLIF(BTRIM(br.status), ''), 'pending')) IN ('pending', 'pending review');

  IF v_pending_req_count > 0 THEN
    RAISE EXCEPTION 'Cannot delete property (%): % pending booking request(s) still reference it.', OLD.id, v_pending_req_count
      USING ERRCODE = 'restrict_violation';
  END IF;

  -- Preserve historical cancelled bookings & processed requests while unblocking DELETE
  UPDATE public.bookings
  SET property_id = NULL
  WHERE property_id = OLD.id
    AND COALESCE(status, 'Active') = 'Cancelled';

  UPDATE public.booking_requests
  SET property_id = NULL
  WHERE property_id = OLD.id;

  RETURN OLD;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_guard_property_deletion ON public.properties;
CREATE TRIGGER trg_guard_property_deletion
  BEFORE DELETE ON public.properties
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_property_deletion();

-- ==========================================
-- 4. STORAGE BUCKETS & POLICIES
-- ==========================================

-- Create the public buckets
INSERT INTO storage.buckets (id, name, public) VALUES 
  ('property-media', 'property-media', true),
  ('brochures', 'brochures', true),
  ('milestones', 'milestones', true),
  ('avatars', 'avatars', true)
ON CONFLICT (id) DO NOTHING;

-- RLS for property-media (Public Read, Admin Write)
DROP POLICY IF EXISTS "Public read property-media" ON storage.objects;
CREATE POLICY "Public read property-media" ON storage.objects FOR SELECT USING (bucket_id = 'property-media');
DROP POLICY IF EXISTS "Admin write property-media" ON storage.objects;
CREATE POLICY "Admin write property-media" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'property-media' AND (SELECT public.is_admin()));
DROP POLICY IF EXISTS "Admin update property-media" ON storage.objects;
CREATE POLICY "Admin update property-media" ON storage.objects FOR UPDATE USING (bucket_id = 'property-media' AND (SELECT public.is_admin()));
DROP POLICY IF EXISTS "Admin delete property-media" ON storage.objects;
CREATE POLICY "Admin delete property-media" ON storage.objects FOR DELETE USING (bucket_id = 'property-media' AND (SELECT public.is_admin()));

-- RLS for brochures (Public Read, Admin Write)
DROP POLICY IF EXISTS "Public read brochures" ON storage.objects;
CREATE POLICY "Public read brochures" ON storage.objects FOR SELECT USING (bucket_id = 'brochures');
DROP POLICY IF EXISTS "Admin write brochures" ON storage.objects;
CREATE POLICY "Admin write brochures" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'brochures' AND (SELECT public.is_admin()));
DROP POLICY IF EXISTS "Admin update brochures" ON storage.objects;
CREATE POLICY "Admin update brochures" ON storage.objects FOR UPDATE USING (bucket_id = 'brochures' AND (SELECT public.is_admin()));
DROP POLICY IF EXISTS "Admin delete brochures" ON storage.objects;
CREATE POLICY "Admin delete brochures" ON storage.objects FOR DELETE USING (bucket_id = 'brochures' AND (SELECT public.is_admin()));

-- RLS for milestones (Public Read, Admin Write)
DROP POLICY IF EXISTS "Public read milestones" ON storage.objects;
CREATE POLICY "Public read milestones" ON storage.objects FOR SELECT USING (bucket_id = 'milestones');
DROP POLICY IF EXISTS "Admin write milestones" ON storage.objects;
CREATE POLICY "Admin write milestones" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'milestones' AND (SELECT public.is_admin()));
DROP POLICY IF EXISTS "Admin update milestones" ON storage.objects;
CREATE POLICY "Admin update milestones" ON storage.objects FOR UPDATE USING (bucket_id = 'milestones' AND (SELECT public.is_admin()));
DROP POLICY IF EXISTS "Admin delete milestones" ON storage.objects;
CREATE POLICY "Admin delete milestones" ON storage.objects FOR DELETE USING (bucket_id = 'milestones' AND (SELECT public.is_admin()));

-- RLS for avatars (Public Read, Owner-scoped active session or Admin write/delete)
DROP POLICY IF EXISTS "Public read avatars" ON storage.objects;
CREATE POLICY "Public read avatars" ON storage.objects FOR SELECT USING (bucket_id = 'avatars');
DROP POLICY IF EXISTS "Auth write avatars" ON storage.objects;
CREATE POLICY "Auth write avatars" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'avatars' AND auth.role() = 'authenticated'
    AND (SELECT public.is_session_valid())
    AND ((storage.foldername(name))[1] = auth.uid()::text OR (SELECT public.is_admin()))
  );
DROP POLICY IF EXISTS "Auth update avatars" ON storage.objects;
CREATE POLICY "Auth update avatars" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'avatars' AND auth.role() = 'authenticated'
    AND (SELECT public.is_session_valid())
    AND ((storage.foldername(name))[1] = auth.uid()::text OR (SELECT public.is_admin()))
  );
DROP POLICY IF EXISTS "Auth delete avatars" ON storage.objects;
CREATE POLICY "Auth delete avatars" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'avatars' AND auth.role() = 'authenticated'
    AND (SELECT public.is_session_valid())
    AND ((storage.foldername(name))[1] = auth.uid()::text OR (SELECT public.is_admin()))
  );

-- ==========================================
-- 5. ROLE GRANTS & REALTIME
-- ==========================================

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO service_role;

-- Least-privilege table privileges for anon (row filtering enforced by RLS)
GRANT SELECT ON TABLE public.properties, public.settings TO anon;
GRANT INSERT ON TABLE public.inquiries, public.newsletter_subscribers, public.booking_requests TO anon;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon;

-- Authenticated client & admin privileges (row/role isolation enforced by RLS + triggers)
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.profiles,
  public.properties,
  public.bookings,
  public.booking_payments,
  public.booking_activity_log,
  public.booking_requests,
  public.inquiries,
  public.newsletter_subscribers,
  public.notifications,
  public.settings
TO authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.wishlist TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- Helper function execution grants
GRANT EXECUTE ON FUNCTION public.is_session_valid() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_user_role() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_super_admin() TO anon, authenticated;

-- Admin parking RPC execution grants (enforced by is_admin() inside each function)
REVOKE ALL ON FUNCTION public.release_parking_slot(UUID, TEXT, TEXT, UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.release_parking_slot(UUID, TEXT, TEXT, UUID, TEXT) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.add_parking_slot(UUID, TEXT, NUMERIC, TEXT, UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.add_parking_slot(UUID, TEXT, NUMERIC, TEXT, UUID, TEXT) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.change_parking_slot(UUID, TEXT, TEXT, NUMERIC, TEXT, UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.change_parking_slot(UUID, TEXT, TEXT, NUMERIC, TEXT, UUID, TEXT) TO authenticated, service_role;

-- Idempotent Realtime publication registration
DO $$
DECLARE
  v_table TEXT;
  v_tables TEXT[] := ARRAY[
    'profiles',
    'properties',
    'settings',
    'wishlist',
    'notifications',
    'inquiries',
    'bookings'
  ];
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    FOREACH v_table IN ARRAY v_tables LOOP
      IF NOT EXISTS (
        SELECT 1
        FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime'
          AND schemaname = 'public'
          AND tablename = v_table
      ) THEN
        EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', v_table);
      END IF;
    END LOOP;
  END IF;
END $$;
