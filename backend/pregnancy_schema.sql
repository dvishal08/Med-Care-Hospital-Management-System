-- ═══════════════════════════════════════════════════════
-- THANI HOSPITAL - PREGNANCY & MATERNITY SCHEMA
-- Run this in your Supabase SQL Editor
-- ═══════════════════════════════════════════════════════

-- 1. PREGNANCY REGISTRATIONS
CREATE TABLE IF NOT EXISTS pregnancy_registrations (
  id                      UUID REFERENCES profiles(id) ON DELETE CASCADE PRIMARY KEY,
  blood_group             TEXT,
  previous_pregnancies    INT DEFAULT 0,
  allergies               TEXT,
  medical_conditions      TEXT,
  emergency_contact_name  TEXT,
  emergency_contact_phone TEXT,
  husband_name            TEXT,
  husband_phone           TEXT,
  insurance_provider      TEXT,
  insurance_policy_no     TEXT,
  edd                     DATE NOT NULL,
  last_period_date        DATE,
  assigned_doctor_id      UUID REFERENCES doctors(id),
  risk_level              TEXT DEFAULT 'Low' CHECK (risk_level IN ('Low', 'Medium', 'High')),
  created_at              TIMESTAMPTZ DEFAULT NOW(),
  updated_at              TIMESTAMPTZ DEFAULT NOW()
);

-- 2. PREGNANCY TRACKER LOGS
CREATE TABLE IF NOT EXISTS pregnancy_logs (
  id            UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  patient_id    UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  week_no       INT NOT NULL,
  symptoms      TEXT[] DEFAULT '{}',
  weight        NUMERIC,
  bp_systolic   INT,
  bp_diastolic  INT,
  sugar_level   NUMERIC,
  mood          TEXT,
  notes         TEXT,
  baby_kick_count INT DEFAULT 0,
  recorded_at   TIMESTAMPTZ DEFAULT NOW()
);

-- 3. MEDICINE & VITAMIN REMINDERS
CREATE TABLE IF NOT EXISTS pregnancy_reminders (
  id                    UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  patient_id            UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  medicine_name         TEXT NOT NULL,
  dosage                TEXT NOT NULL,
  frequency             TEXT NOT NULL,
  time                  TEXT NOT NULL,
  notifications_enabled BOOLEAN DEFAULT TRUE,
  completed_dates       DATE[] DEFAULT '{}',
  created_at            TIMESTAMPTZ DEFAULT NOW()
);

-- 4. MATERNITY ROOM BOOKINGS
CREATE TABLE IF NOT EXISTS pregnancy_room_bookings (
  id            UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  patient_id    UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  room_type     TEXT NOT NULL CHECK (room_type IN ('Standard Suite', 'Deluxe Serenity Suite', 'VIP Maternity Suite')),
  booking_date  DATE NOT NULL,
  status        TEXT DEFAULT 'confirmed' CHECK (status IN ('pending', 'confirmed', 'cancelled')),
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ═══════════════════════════════════════════════════════
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ═══════════════════════════════════════════════════════
ALTER TABLE pregnancy_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE pregnancy_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE pregnancy_reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE pregnancy_room_bookings ENABLE ROW LEVEL SECURITY;

-- Select policies: patient, assigned doctor, admin, or linked family with active status
CREATE POLICY "preg_reg_select" ON pregnancy_registrations FOR SELECT USING (
  id = auth.uid() 
  OR assigned_doctor_id = auth.uid()
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'Admin')
  OR EXISTS (SELECT 1 FROM family_links WHERE family_id = auth.uid() AND patient_id = pregnancy_registrations.id AND status = 'active')
);

CREATE POLICY "preg_reg_insert" ON pregnancy_registrations FOR INSERT WITH CHECK (id = auth.uid());
CREATE POLICY "preg_reg_update" ON pregnancy_registrations FOR UPDATE USING (id = auth.uid() OR assigned_doctor_id = auth.uid());

CREATE POLICY "preg_logs_select" ON pregnancy_logs FOR SELECT USING (
  patient_id = auth.uid()
  OR EXISTS (SELECT 1 FROM pregnancy_registrations r WHERE r.id = patient_id AND r.assigned_doctor_id = auth.uid())
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'Admin')
  OR EXISTS (SELECT 1 FROM family_links WHERE family_id = auth.uid() AND patient_id = pregnancy_logs.patient_id AND status = 'active')
);

CREATE POLICY "preg_logs_insert" ON pregnancy_logs FOR INSERT WITH CHECK (patient_id = auth.uid());

CREATE POLICY "preg_reminders_all" ON pregnancy_reminders FOR ALL USING (
  patient_id = auth.uid()
  OR EXISTS (SELECT 1 FROM family_links WHERE family_id = auth.uid() AND patient_id = pregnancy_reminders.patient_id AND status = 'active')
);

CREATE POLICY "preg_bookings_all" ON pregnancy_room_bookings FOR ALL USING (
  patient_id = auth.uid()
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'Admin')
);

-- Triggers for updated_at
CREATE TRIGGER set_updated_at BEFORE UPDATE ON pregnancy_registrations FOR EACH ROW EXECUTE FUNCTION update_updated_at();
