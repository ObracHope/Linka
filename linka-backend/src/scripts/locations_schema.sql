-- =====================================================
-- TANZANIA LOCATION HIERARCHY: Mkoa → Wilaya → Kata → Mtaa
-- =====================================================

CREATE TABLE IF NOT EXISTS regions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code VARCHAR(5) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    name_sw VARCHAR(100) NOT NULL,
    capital VARCHAR(100),
    status VARCHAR(20) DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS districts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    region_id UUID NOT NULL REFERENCES regions(id) ON DELETE CASCADE,
    code VARCHAR(10) NOT NULL,
    name VARCHAR(100) NOT NULL,
    name_sw VARCHAR(100) NOT NULL,
    district_type VARCHAR(30) DEFAULT 'district',
    status VARCHAR(20) DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(region_id, code)
);

CREATE TABLE IF NOT EXISTS wards (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    district_id UUID NOT NULL REFERENCES districts(id) ON DELETE CASCADE,
    code VARCHAR(10) NOT NULL,
    name VARCHAR(100) NOT NULL,
    name_sw VARCHAR(100) NOT NULL,
    postal_code VARCHAR(10),
    status VARCHAR(20) DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(district_id, code)
);

CREATE TABLE IF NOT EXISTS streets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    ward_id UUID NOT NULL REFERENCES wards(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    name_sw VARCHAR(100) NOT NULL,
    street_type VARCHAR(30) DEFAULT 'street',
    status VARCHAR(20) DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(ward_id, name)
);

CREATE INDEX IF NOT EXISTS idx_districts_region ON districts(region_id);
CREATE INDEX IF NOT EXISTS idx_districts_name ON districts(name);
CREATE INDEX IF NOT EXISTS idx_wards_district ON wards(district_id);
CREATE INDEX IF NOT EXISTS idx_wards_name ON wards(name);
CREATE INDEX IF NOT EXISTS idx_streets_ward ON streets(ward_id);
CREATE INDEX IF NOT EXISTS idx_streets_name ON streets(name);

-- Hostels: location FKs
ALTER TABLE hostels ADD COLUMN IF NOT EXISTS region_id UUID REFERENCES regions(id);
ALTER TABLE hostels ADD COLUMN IF NOT EXISTS district_id UUID REFERENCES districts(id);
ALTER TABLE hostels ADD COLUMN IF NOT EXISTS ward_id UUID REFERENCES wards(id);
ALTER TABLE hostels ADD COLUMN IF NOT EXISTS street_id UUID REFERENCES streets(id);
ALTER TABLE hostels ADD COLUMN IF NOT EXISTS house_number VARCHAR(50);
ALTER TABLE hostels ADD COLUMN IF NOT EXISTS nearest_landmark TEXT;
ALTER TABLE hostels ADD COLUMN IF NOT EXISTS location_path TEXT;

CREATE INDEX IF NOT EXISTS idx_hostels_region ON hostels(region_id);
CREATE INDEX IF NOT EXISTS idx_hostels_district ON hostels(district_id);
CREATE INDEX IF NOT EXISTS idx_hostels_ward ON hostels(ward_id);
CREATE INDEX IF NOT EXISTS idx_hostels_street ON hostels(street_id);

-- Properties: location FKs
ALTER TABLE properties ADD COLUMN IF NOT EXISTS region_id UUID REFERENCES regions(id);
ALTER TABLE properties ADD COLUMN IF NOT EXISTS district_id UUID REFERENCES districts(id);
ALTER TABLE properties ADD COLUMN IF NOT EXISTS ward_id UUID REFERENCES wards(id);
ALTER TABLE properties ADD COLUMN IF NOT EXISTS street_id UUID REFERENCES streets(id);
ALTER TABLE properties ADD COLUMN IF NOT EXISTS house_number VARCHAR(50);
ALTER TABLE properties ADD COLUMN IF NOT EXISTS nearest_landmark TEXT;
ALTER TABLE properties ADD COLUMN IF NOT EXISTS location_path TEXT;

CREATE INDEX IF NOT EXISTS idx_properties_region ON properties(region_id);
CREATE INDEX IF NOT EXISTS idx_properties_district ON properties(district_id);
CREATE INDEX IF NOT EXISTS idx_properties_ward ON properties(ward_id);
CREATE INDEX IF NOT EXISTS idx_properties_street ON properties(street_id);

-- Full-text search on hostels (name + location path + landmark)
ALTER TABLE hostels ADD COLUMN IF NOT EXISTS location_search_vector TSVECTOR;

CREATE OR REPLACE FUNCTION update_hostel_location_search() RETURNS TRIGGER AS $$
DECLARE
  r_name TEXT; d_name TEXT; w_name TEXT; s_name TEXT;
BEGIN
  SELECT name_sw INTO r_name FROM regions WHERE id = NEW.region_id;
  SELECT name_sw INTO d_name FROM districts WHERE id = NEW.district_id;
  SELECT name_sw INTO w_name FROM wards WHERE id = NEW.ward_id;
  SELECT name_sw INTO s_name FROM streets WHERE id = NEW.street_id;

  NEW.location_path := TRIM(BOTH ' > ' FROM CONCAT_WS(' > ',
    NULLIF(r_name, ''), NULLIF(d_name, ''), NULLIF(w_name, ''), NULLIF(s_name, '')
  ));

  NEW.location_search_vector :=
    setweight(to_tsvector('simple', COALESCE(NEW.name, '')), 'A') ||
    setweight(to_tsvector('simple', COALESCE(NEW.location_path, '')), 'B') ||
    setweight(to_tsvector('simple', COALESCE(NEW.house_number, '')), 'C') ||
    setweight(to_tsvector('simple', COALESCE(NEW.nearest_landmark, '')), 'D') ||
    setweight(to_tsvector('simple', COALESCE(NEW.address, '')), 'D');

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_hostel_location_search ON hostels;
CREATE TRIGGER trigger_update_hostel_location_search
    BEFORE INSERT OR UPDATE ON hostels
    FOR EACH ROW
    EXECUTE PROCEDURE update_hostel_location_search();

ALTER TABLE properties ADD COLUMN IF NOT EXISTS location_search_vector TSVECTOR;

CREATE OR REPLACE FUNCTION update_property_location_search() RETURNS TRIGGER AS $$
DECLARE
  r_name TEXT; d_name TEXT; w_name TEXT; s_name TEXT;
BEGIN
  SELECT name_sw INTO r_name FROM regions WHERE id = NEW.region_id;
  SELECT name_sw INTO d_name FROM districts WHERE id = NEW.district_id;
  SELECT name_sw INTO w_name FROM wards WHERE id = NEW.ward_id;
  SELECT name_sw INTO s_name FROM streets WHERE id = NEW.street_id;

  NEW.location_path := TRIM(BOTH ' > ' FROM CONCAT_WS(' > ',
    NULLIF(r_name, ''), NULLIF(d_name, ''), NULLIF(w_name, ''), NULLIF(s_name, '')
  ));

  NEW.location_search_vector :=
    setweight(to_tsvector('simple', COALESCE(NEW.title, '')), 'A') ||
    setweight(to_tsvector('simple', COALESCE(NEW.location_path, '')), 'B') ||
    setweight(to_tsvector('simple', COALESCE(NEW.house_number, '')), 'C') ||
    setweight(to_tsvector('simple', COALESCE(NEW.nearest_landmark, '')), 'D') ||
    setweight(to_tsvector('simple', COALESCE(NEW.address, '')), 'D');

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_property_location_search ON properties;
CREATE TRIGGER trigger_update_property_location_search
    BEFORE INSERT OR UPDATE ON properties
    FOR EACH ROW
    EXECUTE PROCEDURE update_property_location_search();

CREATE INDEX IF NOT EXISTS idx_hostels_location_search ON hostels USING GIN(location_search_vector);
CREATE INDEX IF NOT EXISTS idx_properties_location_search ON properties USING GIN(location_search_vector);
