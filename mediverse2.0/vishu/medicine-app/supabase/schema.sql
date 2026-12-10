-- ============================================================
-- MediScan Database Schema
-- Run this in Supabase SQL Editor FIRST
-- ============================================================

-- ENUMS
CREATE TYPE medicine_type AS ENUM (
  'tablet','capsule','syrup','injection',
  'cream','drops','inhaler','powder','gel'
);

CREATE TYPE prescription_type AS ENUM (
  'otc','prescription','schedule_h'
);

CREATE TYPE pregnancy_safety AS ENUM (
  'safe','caution','unsafe','unknown'
);

-- ============================================================
-- CATEGORIES
-- ============================================================
CREATE TABLE categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  name_ta text,
  slug text NOT NULL UNIQUE,
  icon text,
  color text,
  medicine_count integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- ============================================================
-- MANUFACTURERS
-- ============================================================
CREATE TABLE manufacturers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  country text DEFAULT 'India',
  created_at timestamptz DEFAULT now()
);

-- ============================================================
-- MEDICINES (CORE TABLE)
-- ============================================================
CREATE TABLE medicines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Identity
  name text NOT NULL,
  name_ta text,
  generic_name text,
  brand_name text,
  slug text NOT NULL UNIQUE,
  barcode text,

  -- Classification
  category_id uuid REFERENCES categories(id),
  medicine_type medicine_type NOT NULL,
  prescription_type prescription_type DEFAULT 'otc',

  -- Descriptions
  description text,
  description_ta text,
  short_description text,

  -- Usage
  uses text[],
  uses_ta text[],
  symptoms_treated text[],
  why_prescribed text,
  why_prescribed_ta text,
  how_it_works text,
  how_it_works_ta text,

  -- Dosage
  dosage_adult text,
  dosage_child text,
  dosage_elderly text,
  dosage_frequency text,
  before_after_food text,
  missed_dose_instructions text,
  overdose_warning text,

  -- Safety
  side_effects text[],
  side_effects_ta text[],
  serious_side_effects text[],
  warnings text[],
  contraindications text[],
  drug_interactions text[],

  -- Demographics
  min_age_years integer DEFAULT 0,
  pregnancy_safety pregnancy_safety DEFAULT 'unknown',
  breastfeeding_safe boolean,
  child_safe boolean DEFAULT true,
  driving_safe boolean DEFAULT true,

  -- Storage
  storage_instructions text,
  storage_temp text,
  expiry_months integer,

  -- Commercial
  price_inr decimal(10,2),
  pack_size text,
  manufacturer_id uuid REFERENCES manufacturers(id),
  is_available boolean DEFAULT true,

  -- Media
  image_url text,

  -- Metadata flags
  is_new boolean DEFAULT true,
  is_featured boolean DEFAULT false,
  is_trending boolean DEFAULT false,
  is_emergency boolean DEFAULT false,

  -- Stats
  rating decimal(3,2) DEFAULT 0,
  view_count integer DEFAULT 0,

  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- ============================================================
-- MEDICINE ALTERNATIVES (Many-to-Many)
-- ============================================================
CREATE TABLE medicine_alternatives (
  medicine_id uuid REFERENCES medicines(id) ON DELETE CASCADE,
  alternative_id uuid REFERENCES medicines(id) ON DELETE CASCADE,
  PRIMARY KEY (medicine_id, alternative_id)
);

-- ============================================================
-- USER PROFILES
-- ============================================================
CREATE TABLE profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text UNIQUE,
  full_name text,
  avatar_url text,
  language text DEFAULT 'en',
  dark_mode boolean DEFAULT true,
  is_admin boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- ============================================================
-- BOOKMARKS
-- ============================================================
CREATE TABLE bookmarks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  medicine_id uuid REFERENCES medicines(id) ON DELETE CASCADE NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, medicine_id)
);

-- ============================================================
-- REVIEWS
-- ============================================================
CREATE TABLE reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  medicine_id uuid REFERENCES medicines(id) ON DELETE CASCADE NOT NULL,
  rating integer CHECK (rating BETWEEN 1 AND 5) NOT NULL,
  comment text,
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, medicine_id)
);

-- ============================================================
-- SCAN HISTORY
-- ============================================================
CREATE TABLE scan_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  medicine_id uuid REFERENCES medicines(id),
  scan_type text,
  created_at timestamptz DEFAULT now()
);

-- ============================================================
-- SEARCH HISTORY
-- ============================================================
CREATE TABLE search_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  query text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- ============================================================
-- FULL TEXT SEARCH INDEX
-- ============================================================
CREATE INDEX medicines_search_idx ON medicines
  USING gin(to_tsvector('english',
    name || ' ' || COALESCE(generic_name,'') ||
    ' ' || COALESCE(brand_name,'') ||
    ' ' || COALESCE(description,'')));

CREATE INDEX medicines_category_idx ON medicines(category_id);
CREATE INDEX medicines_slug_idx ON medicines(slug);
CREATE INDEX medicines_barcode_idx ON medicines(barcode);

-- ============================================================
-- AUTO-UPDATED TIMESTAMP TRIGGER
-- ============================================================
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER medicines_updated_at
  BEFORE UPDATE ON medicines
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ============================================================
-- UPDATE CATEGORY COUNT TRIGGER
-- ============================================================
CREATE OR REPLACE FUNCTION sync_category_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    UPDATE categories
      SET medicine_count = (
        SELECT COUNT(*) FROM medicines WHERE category_id = OLD.category_id
      )
      WHERE id = OLD.category_id;
    RETURN OLD;
  ELSE
    UPDATE categories
      SET medicine_count = (
        SELECT COUNT(*) FROM medicines WHERE category_id = NEW.category_id
      )
      WHERE id = NEW.category_id;
    RETURN NEW;
  END IF;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER medicines_category_sync
  AFTER INSERT OR UPDATE OR DELETE ON medicines
  FOR EACH ROW EXECUTE FUNCTION sync_category_count();

-- ============================================================
-- AUTO-CREATE PROFILE ON SIGNUP
-- ============================================================
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, full_name, avatar_url)
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'avatar_url'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
ALTER TABLE medicines ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE manufacturers ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE scan_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE search_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE medicine_alternatives ENABLE ROW LEVEL SECURITY;

-- Medicines: public read, admin write
CREATE POLICY "public_read_medicines" ON medicines
  FOR SELECT USING (true);

CREATE POLICY "admin_insert_medicines" ON medicines
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true)
  );

CREATE POLICY "admin_update_medicines" ON medicines
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true)
  );

CREATE POLICY "admin_delete_medicines" ON medicines
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true)
  );

-- Categories: public read, admin write
CREATE POLICY "public_read_categories" ON categories
  FOR SELECT USING (true);

CREATE POLICY "admin_write_categories" ON categories
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true)
  );

-- Manufacturers: public read
CREATE POLICY "public_read_manufacturers" ON manufacturers
  FOR SELECT USING (true);

CREATE POLICY "admin_write_manufacturers" ON manufacturers
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true)
  );

-- Alternatives: public read
CREATE POLICY "public_read_alternatives" ON medicine_alternatives
  FOR SELECT USING (true);

-- Profiles: users own their profile
CREATE POLICY "own_profile_select" ON profiles
  FOR SELECT USING (true);

CREATE POLICY "own_profile_update" ON profiles
  FOR UPDATE USING (auth.uid() = id);

-- Bookmarks
CREATE POLICY "own_bookmarks" ON bookmarks
  FOR ALL USING (auth.uid() = user_id);

-- Reviews: public read, own write
CREATE POLICY "public_read_reviews" ON reviews
  FOR SELECT USING (true);

CREATE POLICY "own_reviews" ON reviews
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "own_reviews_update" ON reviews
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "own_reviews_delete" ON reviews
  FOR DELETE USING (auth.uid() = user_id);

-- Scan history
CREATE POLICY "own_scan_history" ON scan_history
  FOR ALL USING (auth.uid() = user_id);

-- Search history
CREATE POLICY "own_search_history" ON search_history
  FOR ALL USING (auth.uid() = user_id);

-- ============================================================
-- STORAGE BUCKET
-- ============================================================
INSERT INTO storage.buckets (id, name, public)
  VALUES ('medicine-images', 'medicine-images', true)
  ON CONFLICT DO NOTHING;

CREATE POLICY "public_read_images" ON storage.objects
  FOR SELECT USING (bucket_id = 'medicine-images');

CREATE POLICY "admin_upload_images" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'medicine-images' AND
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true)
  );

CREATE POLICY "admin_delete_images" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'medicine-images' AND
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true)
  );
