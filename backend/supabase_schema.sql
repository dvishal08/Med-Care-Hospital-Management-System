-- ═══════════════════════════════════════════════════════
-- THANI HOSPITAL - SUPABASE DATABASE SCHEMA
-- Run this in Supabase SQL Editor
-- ═══════════════════════════════════════════════════════

-- 1. PROFILES (linked to auth.users)
CREATE TABLE IF NOT EXISTS profiles (
  id           UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  full_name    TEXT NOT NULL DEFAULT '',
  email        TEXT UNIQUE,
  phone        TEXT,
  role         TEXT NOT NULL DEFAULT 'Patient' CHECK (role IN ('Patient','Family','Doctor','Nurse','Ambulance Driver','Admin')),
  avatar_url   TEXT,
  date_of_birth DATE,
  gender       TEXT,
  address      TEXT,
  blood_group  TEXT,
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW()
);

-- 2. DOCTORS (extra info for Doctor role)
CREATE TABLE IF NOT EXISTS doctors (
  id           UUID REFERENCES profiles(id) ON DELETE CASCADE PRIMARY KEY,
  specialty    TEXT NOT NULL,
  experience_years INT DEFAULT 0,
  fee          NUMERIC DEFAULT 100,
  rating       NUMERIC DEFAULT 4.5,
  reviews_count INT DEFAULT 0,
  available    BOOLEAN DEFAULT TRUE,
  bio          TEXT,
  hospital     TEXT DEFAULT 'Medcare Main Hospital',
  tags         TEXT[] DEFAULT '{}',
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- 3. APPOINTMENTS
CREATE TABLE IF NOT EXISTS appointments (
  id           UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  patient_id   UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  doctor_id    UUID REFERENCES doctors(id) ON DELETE CASCADE NOT NULL,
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

-- 4. PRESCRIPTIONS
CREATE TABLE IF NOT EXISTS prescriptions (
  id           UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  patient_id   UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  doctor_id    UUID REFERENCES doctors(id) ON DELETE CASCADE NOT NULL,
  appointment_id UUID REFERENCES appointments(id),
  diagnosis    TEXT NOT NULL,
  notes        TEXT,
  issued_at    TIMESTAMPTZ DEFAULT NOW(),
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- 5. MEDICINES (within a prescription)
CREATE TABLE IF NOT EXISTS medicines (
  id              UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  prescription_id UUID REFERENCES prescriptions(id) ON DELETE CASCADE NOT NULL,
  name            TEXT NOT NULL,
  dosage          TEXT,
  frequency       TEXT,
  duration        TEXT,
  notes           TEXT
);

-- 6. MEDICAL REPORTS
CREATE TABLE IF NOT EXISTS medical_reports (
  id           UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  patient_id   UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  doctor_id    UUID REFERENCES doctors(id),
  title        TEXT NOT NULL,
  type         TEXT,
  file_url     TEXT,
  notes        TEXT,
  report_date  DATE DEFAULT CURRENT_DATE,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- 7. EMERGENCIES (SOS requests)
CREATE TABLE IF NOT EXISTS emergencies (
  id           UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  patient_id   UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  driver_id    UUID REFERENCES profiles(id),
  latitude     NUMERIC,
  longitude    NUMERIC,
  address      TEXT,
  type         TEXT DEFAULT 'General Emergency',
  status       TEXT DEFAULT 'pending' CHECK (status IN ('pending','accepted','dispatched','arrived','completed','cancelled')),
  priority     TEXT DEFAULT 'P1' CHECK (priority IN ('P1','P2','P3')),
  notes        TEXT,
  eta_minutes  INT,
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW()
);

-- 8. NURSE TASKS
CREATE TABLE IF NOT EXISTS nurse_tasks (
  id           UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  nurse_id     UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  patient_id   UUID REFERENCES profiles(id),
  task         TEXT NOT NULL,
  ward         TEXT,
  priority     TEXT DEFAULT 'normal' CHECK (priority IN ('normal','high','critical')),
  status       TEXT DEFAULT 'pending' CHECK (status IN ('pending','in-progress','done')),
  scheduled_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- 9. VITALS
CREATE TABLE IF NOT EXISTS vitals (
  id           UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  patient_id   UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  nurse_id     UUID REFERENCES profiles(id),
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

-- 10. NOTIFICATIONS
CREATE TABLE IF NOT EXISTS notifications (
  id           UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id      UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  title        TEXT NOT NULL,
  message      TEXT,
  type         TEXT DEFAULT 'info' CHECK (type IN ('info','success','warning','error')),
  read         BOOLEAN DEFAULT FALSE,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- ═══════════════════════════════════════════════════════
-- ROW LEVEL SECURITY
-- ═══════════════════════════════════════════════════════
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE doctors ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE prescriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE medicines ENABLE ROW LEVEL SECURITY;
ALTER TABLE medical_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE emergencies ENABLE ROW LEVEL SECURITY;
ALTER TABLE nurse_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE vitals ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Profiles: users see their own, admins see all
CREATE POLICY "profiles_select" ON profiles FOR SELECT USING (
  auth.uid() = id OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'Admin')
);
CREATE POLICY "profiles_update" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "profiles_insert" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- Doctors: anyone authenticated can view
CREATE POLICY "doctors_select" ON doctors FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "doctors_manage" ON doctors FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('Admin','Doctor'))
);

-- Appointments: patient/doctor of that appointment or admin
CREATE POLICY "appointments_select" ON appointments FOR SELECT USING (
  patient_id = auth.uid() OR doctor_id = auth.uid()
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'Admin')
);
CREATE POLICY "appointments_insert" ON appointments FOR INSERT WITH CHECK (patient_id = auth.uid());
CREATE POLICY "appointments_update" ON appointments FOR UPDATE USING (
  patient_id = auth.uid() OR doctor_id = auth.uid()
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'Admin')
);

-- Prescriptions: patient or issuing doctor
CREATE POLICY "prescriptions_select" ON prescriptions FOR SELECT USING (
  patient_id = auth.uid() OR doctor_id = auth.uid()
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'Admin')
);
CREATE POLICY "prescriptions_insert" ON prescriptions FOR INSERT WITH CHECK (doctor_id = auth.uid());

-- Medicines: follow prescription policy
CREATE POLICY "medicines_select" ON medicines FOR SELECT USING (
  EXISTS (SELECT 1 FROM prescriptions p WHERE p.id = prescription_id
    AND (p.patient_id = auth.uid() OR p.doctor_id = auth.uid()))
);
CREATE POLICY "medicines_insert" ON medicines FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM prescriptions p WHERE p.id = prescription_id AND p.doctor_id = auth.uid())
);

-- Emergencies: patient or driver or admin
CREATE POLICY "emergencies_select" ON emergencies FOR SELECT USING (
  patient_id = auth.uid() OR driver_id = auth.uid()
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('Admin','Ambulance Driver'))
);
CREATE POLICY "emergencies_insert" ON emergencies FOR INSERT WITH CHECK (patient_id = auth.uid());
CREATE POLICY "emergencies_update" ON emergencies FOR UPDATE USING (
  patient_id = auth.uid() OR driver_id = auth.uid()
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('Admin','Ambulance Driver'))
);

-- Notifications: own only
CREATE POLICY "notifications_select" ON notifications FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "notifications_update" ON notifications FOR UPDATE USING (user_id = auth.uid());

-- Nurse tasks: nurse or admin
CREATE POLICY "nurse_tasks_select" ON nurse_tasks FOR SELECT USING (
  nurse_id = auth.uid() OR patient_id = auth.uid()
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'Admin')
);

-- Vitals: patient, nurse, or admin
CREATE POLICY "vitals_select" ON vitals FOR SELECT USING (
  patient_id = auth.uid() OR nurse_id = auth.uid()
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('Admin','Doctor','Nurse'))
);

-- Medical Reports
CREATE POLICY "reports_select" ON medical_reports FOR SELECT USING (
  patient_id = auth.uid() OR doctor_id = auth.uid()
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'Admin')
);

-- ═══════════════════════════════════════════════════════
-- AUTO-UPDATE TRIGGER
-- ═══════════════════════════════════════════════════════
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_updated_at BEFORE UPDATE ON profiles    FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER set_updated_at BEFORE UPDATE ON appointments FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER set_updated_at BEFORE UPDATE ON emergencies  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- AUTO-CREATE PROFILE ON SIGNUP
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email,'@',1)),
    COALESCE(NEW.raw_user_meta_data->>'role', 'Patient')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ═══════════════════════════════════════════════════════
-- ENABLE REALTIME (run in Supabase dashboard)
-- ═══════════════════════════════════════════════════════
-- ALTER PUBLICATION supabase_realtime ADD TABLE appointments;
-- ALTER PUBLICATION supabase_realtime ADD TABLE emergencies;
-- ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
-- ALTER PUBLICATION supabase_realtime ADD TABLE nurse_tasks;
