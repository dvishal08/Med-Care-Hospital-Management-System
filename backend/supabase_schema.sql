-- ═══════════════════════════════════════════════════════
-- MEDCARE HOSPITAL - COMPLETE SUPABASE DATABASE SCHEMA
-- Matches live schema applied on Supabase project
-- ═══════════════════════════════════════════════════════

CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC;
REVOKE ALL ON SCHEMA private FROM anon, authenticated;

-- 1. PROFILES (linked to auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id                     UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  full_name              TEXT NOT NULL DEFAULT '',
  email                  TEXT UNIQUE,
  phone                  TEXT,
  role                   TEXT NOT NULL DEFAULT 'Patient' CHECK (role IN ('Patient','Family','Doctor','Nurse','Ambulance Driver','Admin')),
  avatar_url             TEXT,
  date_of_birth          DATE,
  gender                 TEXT,
  address                TEXT,
  blood_group            TEXT,
  health_score           INT DEFAULT 88,
  health_status          TEXT DEFAULT 'Good',
  last_health_assessment TIMESTAMPTZ,
  created_at             TIMESTAMPTZ DEFAULT NOW(),
  updated_at             TIMESTAMPTZ DEFAULT NOW()
);

-- Non-recursive helper in unexposed private schema
CREATE OR REPLACE FUNCTION private.get_my_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT role FROM public.profiles WHERE id = (SELECT auth.uid());
$$;

REVOKE ALL ON FUNCTION private.get_my_role() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.get_my_role() TO authenticated;

-- 2. PATIENTS
CREATE TABLE IF NOT EXISTS public.patients (
  id                UUID REFERENCES public.profiles(id) ON DELETE CASCADE PRIMARY KEY,
  blood_group       TEXT,
  medical_history   TEXT,
  emergency_contact TEXT,
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

-- 3. DOCTORS (extra info for Doctor role)
CREATE TABLE IF NOT EXISTS public.doctors (
  id               UUID REFERENCES public.profiles(id) ON DELETE CASCADE PRIMARY KEY,
  specialty        TEXT NOT NULL DEFAULT 'General Physician',
  experience_years INT DEFAULT 0,
  fee              NUMERIC DEFAULT 500,
  rating           NUMERIC DEFAULT 4.8,
  reviews_count    INT DEFAULT 0,
  available        BOOLEAN DEFAULT TRUE,
  bio              TEXT,
  hospital         TEXT DEFAULT 'Medcare Main Hospital',
  tags             TEXT[] DEFAULT '{}',
  created_at       TIMESTAMPTZ DEFAULT NOW()
);

-- 4. APPOINTMENTS
CREATE TABLE IF NOT EXISTS public.appointments (
  id           UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  patient_id   UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  doctor_id    UUID REFERENCES public.doctors(id) ON DELETE CASCADE NOT NULL,
  scheduled_at TIMESTAMPTZ NOT NULL,
  duration_min INT DEFAULT 30,
  type         TEXT DEFAULT 'In-Person' CHECK (type IN ('In-Person','Online')),
  status       TEXT DEFAULT 'upcoming' CHECK (status IN ('upcoming','completed','cancelled','no-show')),
  reason       TEXT,
  notes        TEXT,
  location     TEXT,
  meeting_link TEXT,
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW()
);

-- 5. PRESCRIPTIONS
CREATE TABLE IF NOT EXISTS public.prescriptions (
  id             UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  patient_id     UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  doctor_id      UUID REFERENCES public.doctors(id) ON DELETE CASCADE NOT NULL,
  appointment_id UUID REFERENCES public.appointments(id) ON DELETE SET NULL,
  diagnosis      TEXT NOT NULL,
  notes          TEXT,
  issued_at      TIMESTAMPTZ DEFAULT NOW(),
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

-- 6. MEDICINES (within a prescription)
CREATE TABLE IF NOT EXISTS public.medicines (
  id              UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  prescription_id UUID REFERENCES public.prescriptions(id) ON DELETE CASCADE NOT NULL,
  name            TEXT NOT NULL,
  dosage          TEXT,
  frequency       TEXT,
  duration        TEXT,
  notes           TEXT
);

-- 7. MEDICAL REPORTS
CREATE TABLE IF NOT EXISTS public.medical_reports (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  patient_id  UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  doctor_id   UUID REFERENCES public.doctors(id) ON DELETE SET NULL,
  title       TEXT NOT NULL,
  type        TEXT,
  file_url    TEXT,
  notes       TEXT,
  results     JSONB DEFAULT '[]'::jsonb,
  report_date DATE DEFAULT CURRENT_DATE,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- 8. EMERGENCIES (SOS requests & Ambulance Bookings)
CREATE TABLE IF NOT EXISTS public.emergencies (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  patient_id  UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  driver_id   UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  latitude    NUMERIC,
  longitude   NUMERIC,
  address     TEXT,
  type        TEXT DEFAULT 'General Emergency',
  status      TEXT DEFAULT 'pending' CHECK (status IN ('pending','accepted','dispatched','arrived','completed','cancelled','resolved')),
  priority    TEXT DEFAULT 'P1' CHECK (priority IN ('P1','P2','P3')),
  notes       TEXT,
  eta_minutes INT,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

-- 9. DRIVER LOCATIONS
CREATE TABLE IF NOT EXISTS public.driver_locations (
  driver_id  UUID REFERENCES public.profiles(id) ON DELETE CASCADE PRIMARY KEY,
  latitude   NUMERIC NOT NULL,
  longitude  NUMERIC NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. NURSE TASKS
CREATE TABLE IF NOT EXISTS public.nurse_tasks (
  id           UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  nurse_id     UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  patient_id   UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  task         TEXT NOT NULL,
  ward         TEXT,
  priority     TEXT DEFAULT 'normal' CHECK (priority IN ('normal','high','critical','Normal','High','Critical')),
  status       TEXT DEFAULT 'pending' CHECK (status IN ('pending','in-progress','done')),
  scheduled_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- 11. NURSE BOOKING REQUESTS
CREATE TABLE IF NOT EXISTS public.nurse_requests (
  id             UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  patient_id     UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  nurse_id       UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  service_type   TEXT NOT NULL,
  reason         TEXT,
  preferred_date DATE,
  preferred_time TEXT,
  notes          TEXT,
  status         TEXT DEFAULT 'pending' CHECK (status IN ('pending','accepted','rejected','cancelled','completed')),
  created_at     TIMESTAMPTZ DEFAULT NOW(),
  updated_at     TIMESTAMPTZ DEFAULT NOW()
);

-- 12. VITALS
CREATE TABLE IF NOT EXISTS public.vitals (
  id           UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  patient_id   UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  nurse_id     UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  bp_systolic  INT,
  bp_diastolic INT,
  pulse        INT,
  temperature  NUMERIC,
  spo2         INT,
  weight       NUMERIC,
  height       NUMERIC,
  notes        TEXT,
  recorded_at  TIMESTAMPTZ DEFAULT NOW()
);

-- 13. NOTIFICATIONS
CREATE TABLE IF NOT EXISTS public.notifications (
  id         UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id    UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  title      TEXT NOT NULL,
  message    TEXT,
  type       TEXT DEFAULT 'info' CHECK (type IN ('info','success','warning','error')),
  metadata   JSONB DEFAULT '{}'::jsonb,
  read       BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 14. MESSAGES
CREATE TABLE IF NOT EXISTS public.messages (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  sender_id   UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  receiver_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  content     TEXT NOT NULL,
  read        BOOLEAN DEFAULT FALSE,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- 15. FAMILY LINKS
CREATE TABLE IF NOT EXISTS public.family_links (
  id           UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  family_id    UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  patient_id   UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  relationship TEXT DEFAULT 'Family Member',
  status       TEXT DEFAULT 'pending' CHECK (status IN ('pending','active','rejected')),
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (family_id, patient_id)
);

-- 16. COMPLAINTS
CREATE TABLE IF NOT EXISTS public.complaints (
  id               UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  patient_id       UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  target_role      TEXT NOT NULL,
  target_id        UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  message          TEXT NOT NULL,
  status           TEXT DEFAULT 'pending' CHECK (status IN ('pending','in-progress','resolved')),
  resolution_notes TEXT,
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  updated_at       TIMESTAMPTZ DEFAULT NOW()
);

-- 17. MEDIVERSE MEDICINES CATALOG
CREATE TABLE IF NOT EXISTS public.mediverse_medicines (
  id               SERIAL PRIMARY KEY,
  name             TEXT NOT NULL,
  "nameTa"         TEXT DEFAULT '',
  "genericName"    TEXT DEFAULT '',
  "genericNameTa"  TEXT DEFAULT '',
  manufacturer     TEXT DEFAULT 'Medcare Labs',
  "manufacturerTa" TEXT DEFAULT '',
  type             TEXT DEFAULT 'Tablet',
  form             TEXT DEFAULT 'Tablet',
  category         TEXT DEFAULT 'General',
  price            NUMERIC DEFAULT 0,
  "isDangerous"    BOOLEAN DEFAULT FALSE,
  stock            INT DEFAULT 100,
  image            TEXT DEFAULT '',
  "detailsEn"      JSONB DEFAULT '{}'::jsonb,
  "detailsTa"      JSONB DEFAULT '{}'::jsonb,
  created_at       TIMESTAMPTZ DEFAULT NOW()
);

-- AUTO-UPDATE TRIGGERS
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS set_updated_at ON public.profiles;
CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

DROP TRIGGER IF EXISTS set_updated_at ON public.patients;
CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.patients FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

DROP TRIGGER IF EXISTS set_updated_at ON public.appointments;
CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.appointments FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

DROP TRIGGER IF EXISTS set_updated_at ON public.emergencies;
CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.emergencies FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

DROP TRIGGER IF EXISTS set_updated_at ON public.nurse_requests;
CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.nurse_requests FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

DROP TRIGGER IF EXISTS set_updated_at ON public.family_links;
CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.family_links FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

DROP TRIGGER IF EXISTS set_updated_at ON public.complaints;
CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.complaints FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- AUTO-CREATE PROFILE ON SIGNUP (locked inside private schema)
CREATE OR REPLACE FUNCTION private.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_role TEXT;
BEGIN
  v_role := COALESCE(NEW.raw_user_meta_data->>'role', 'Patient');
  IF v_role NOT IN ('Patient','Family','Doctor','Nurse','Ambulance Driver','Admin') THEN
    v_role := 'Patient';
  END IF;

  INSERT INTO public.profiles (id, email, full_name, role, phone)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NULLIF(NEW.raw_user_meta_data->>'full_name', ''), split_part(COALESCE(NEW.email, 'user'), '@', 1)),
    v_role,
    NEW.raw_user_meta_data->>'phone'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.handle_new_user() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION private.handle_new_user();
