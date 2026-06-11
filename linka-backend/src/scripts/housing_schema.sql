-- =====================================================
-- HOUSING MODULE - Properties (Type A) + Hostels (Type B)
-- DO NOT combine with regular products
-- =====================================================

-- Drop legacy housing tables if present
DROP TABLE IF EXISTS rent_payments CASCADE;
DROP TABLE IF EXISTS hostel_bookings CASCADE;
DROP TABLE IF EXISTS room_availability CASCADE;
DROP TABLE IF EXISTS hostel_rooms CASCADE;
DROP TABLE IF EXISTS rental_bookings CASCADE;
DROP TABLE IF EXISTS properties CASCADE;
DROP TABLE IF EXISTS room_bookings CASCADE;
DROP TABLE IF EXISTS rooms CASCADE;
DROP TABLE IF EXISTS hostels CASCADE;

-- TYPE A: Rental houses / apartments
CREATE TABLE properties (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    landlord_id UUID REFERENCES users(id) ON DELETE CASCADE,
    property_type VARCHAR(50) NOT NULL,
    title VARCHAR(200) NOT NULL,
    slug VARCHAR(200) UNIQUE NOT NULL,
    description TEXT,
    address TEXT NOT NULL,
    latitude DECIMAL(10,8) NOT NULL,
    longitude DECIMAL(11,8) NOT NULL,
    city VARCHAR(100),
    area VARCHAR(100),
    bedrooms INT,
    bathrooms INT,
    size_sqm DECIMAL(8,2),
    price_per_month DECIMAL(15,2) NOT NULL,
    deposit_months INT DEFAULT 1,
    minimum_stay_months INT DEFAULT 1,
    is_furnished BOOLEAN DEFAULT FALSE,
    has_parking BOOLEAN DEFAULT FALSE,
    has_security BOOLEAN DEFAULT FALSE,
    has_water_tank BOOLEAN DEFAULT FALSE,
    has_solar BOOLEAN DEFAULT FALSE,
    images TEXT[],
    status VARCHAR(20) DEFAULT 'available',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE rental_bookings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
    tenant_id UUID REFERENCES users(id),
    check_in DATE NOT NULL,
    check_out DATE,
    monthly_rent DECIMAL(15,2) NOT NULL,
    deposit_paid DECIMAL(15,2) NOT NULL,
    total_paid DECIMAL(15,2),
    status VARCHAR(20) DEFAULT 'pending',
    lease_agreement_url TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- TYPE B: Hostels with multiple rooms
CREATE TABLE hostels (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    owner_id UUID REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(200) NOT NULL,
    slug VARCHAR(200) UNIQUE NOT NULL,
    description TEXT,
    address TEXT NOT NULL,
    latitude DECIMAL(10,8) NOT NULL,
    longitude DECIMAL(11,8) NOT NULL,
    city VARCHAR(100),
    area VARCHAR(100),
    contact_phone VARCHAR(20),
    contact_email VARCHAR(255),
    rating DECIMAL(3,2) DEFAULT 0,
    total_reviews INT DEFAULT 0,
    images TEXT[],
    amenities JSONB,
    rules TEXT,
    is_verified BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE hostel_rooms (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    hostel_id UUID REFERENCES hostels(id) ON DELETE CASCADE,
    room_number VARCHAR(50),
    room_type VARCHAR(50) NOT NULL,
    name VARCHAR(100),
    description TEXT,
    price_per_month DECIMAL(15,2) NOT NULL,
    deposit_amount DECIMAL(15,2),
    capacity INT NOT NULL,
    current_occupancy INT DEFAULT 0,
    size_sqm DECIMAL(5,2),
    floor_number INT,
    has_private_bathroom BOOLEAN DEFAULT FALSE,
    has_balcony BOOLEAN DEFAULT FALSE,
    has_window BOOLEAN DEFAULT TRUE,
    images TEXT[],
    amenities JSONB,
    is_active BOOLEAN DEFAULT TRUE,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(hostel_id, room_number)
);

CREATE TABLE room_availability (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    room_id UUID REFERENCES hostel_rooms(id) ON DELETE CASCADE,
    available_date DATE NOT NULL,
    available_beds INT DEFAULT 1,
    is_fully_booked BOOLEAN DEFAULT FALSE,
    UNIQUE(room_id, available_date)
);

CREATE TABLE hostel_bookings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    room_id UUID REFERENCES hostel_rooms(id) ON DELETE CASCADE,
    tenant_id UUID REFERENCES users(id),
    booking_number VARCHAR(50) UNIQUE NOT NULL,
    check_in DATE NOT NULL,
    check_out DATE NOT NULL,
    number_of_beds INT NOT NULL,
    total_rent DECIMAL(15,2) NOT NULL,
    deposit_paid DECIMAL(15,2),
    status VARCHAR(20) DEFAULT 'pending',
    lease_agreement_url TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE rent_payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    booking_id UUID REFERENCES hostel_bookings(id) ON DELETE CASCADE,
    payment_month DATE NOT NULL,
    amount DECIMAL(15,2) NOT NULL,
    due_date DATE NOT NULL,
    paid_date DATE,
    payment_id UUID REFERENCES payments(id),
    status VARCHAR(20) DEFAULT 'pending',
    late_fee DECIMAL(15,2) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_properties_landlord ON properties(landlord_id);
CREATE INDEX idx_properties_location ON properties(latitude, longitude);
CREATE INDEX idx_properties_status ON properties(status);
CREATE INDEX idx_hostels_owner ON hostels(owner_id);
CREATE INDEX idx_hostels_location ON hostels(latitude, longitude);
CREATE INDEX idx_hostel_rooms_hostel ON hostel_rooms(hostel_id);
CREATE INDEX idx_hostel_rooms_type ON hostel_rooms(room_type);
CREATE INDEX idx_hostel_rooms_price ON hostel_rooms(price_per_month);
CREATE INDEX idx_room_availability_date ON room_availability(available_date);
CREATE INDEX idx_room_availability_room ON room_availability(room_id);
CREATE INDEX idx_hostel_bookings_tenant ON hostel_bookings(tenant_id);
CREATE INDEX idx_hostel_bookings_dates ON hostel_bookings(check_in, check_out);
CREATE INDEX idx_rent_payments_booking ON rent_payments(booking_id);
CREATE INDEX idx_rent_payments_status ON rent_payments(status);
