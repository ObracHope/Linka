const { v4: uuidv4 } = require('uuid');
const db = require('../config/database');
const { slugify, paginate, apiResponse } = require('../utils/helpers');
const { getLocationLabels, buildLocationFilter } = require('../utils/locationHelpers');
const {
  monthsBetween, eachDateInRange, generateBookingNumber, roomIsAvailable,
} = require('../utils/housingHelpers');

const ROOM_TYPES = ['single', 'double', 'triple', 'shared_4', 'shared_6', 'shared_8'];

function formatRoom(row) {
  return {
    id: row.id,
    room_number: row.room_number,
    room_type: row.room_type,
    name: row.name,
    description: row.description,
    price_per_month: parseFloat(row.price_per_month),
    deposit_amount: row.deposit_amount ? parseFloat(row.deposit_amount) : null,
    capacity: row.capacity,
    current_occupancy: row.current_occupancy,
    is_available: roomIsAvailable(row),
    size_sqm: row.size_sqm ? parseFloat(row.size_sqm) : null,
    floor_number: row.floor_number,
    has_private_bathroom: row.has_private_bathroom,
    has_balcony: row.has_balcony,
    has_window: row.has_window,
    images: row.images || [],
    amenities: row.amenities || {},
  };
}

async function getHostelAvailabilityMeta(hostelId) {
  const result = await db.query(
    `SELECT
      COALESCE(SUM(GREATEST(capacity - current_occupancy, 0)), 0) AS available_rooms,
      MIN(price_per_month) AS min_price,
      MAX(price_per_month) AS max_price
     FROM hostel_rooms WHERE hostel_id = $1 AND is_active = TRUE`,
    [hostelId]
  );
  const row = result.rows[0];
  const available = parseInt(row.available_rooms || 0, 10);
  let availability_status = 'FULL';
  if (available >= 3) availability_status = 'AVAILABLE';
  else if (available > 0) availability_status = 'LIMITED';
  return {
    available_rooms: available,
    price_range: {
      min: row.min_price ? parseFloat(row.min_price) : null,
      max: row.max_price ? parseFloat(row.max_price) : null,
    },
    availability_status,
  };
}

async function buildRoomTypesSummary(hostelId) {
  const result = await db.query(
    `SELECT room_type,
            MIN(price_per_month) AS min_price,
            SUM(GREATEST(capacity - current_occupancy, 0)) AS available
     FROM hostel_rooms
     WHERE hostel_id = $1 AND is_active = TRUE
     GROUP BY room_type`,
    [hostelId]
  );
  const summary = {};
  for (const row of result.rows) {
    summary[row.room_type] = {
      min_price: parseFloat(row.min_price),
      available: parseInt(row.available, 10),
    };
  }
  return summary;
}

exports.listHostels = async (req, res) => {
  const { page, limit, offset } = paginate(req.query.page, req.query.limit);
  const {
    city, area, min_price, q,
    region_id, district_id, ward_id, street_id,
  } = req.query;

  const conditions = ['h.is_active = TRUE'];
  const params = [];
  let i = 1;

  if (city) {
    conditions.push(`h.city ILIKE $${i++}`);
    params.push(`%${city}%`);
  }
  if (area) {
    conditions.push(`h.area ILIKE $${i++}`);
    params.push(`%${area}%`);
  }
  if (q) {
    conditions.push(`(h.name ILIKE $${i} OR h.address ILIKE $${i} OR h.location_path ILIKE $${i})`);
    params.push(`%${q}%`);
    i++;
  }

  const loc = buildLocationFilter('h', { region_id, district_id, ward_id, street_id }, params);
  conditions.push(...loc.conditions);
  i = loc.nextIndex;

  const where = `WHERE ${conditions.join(' AND ')}`;
  const countResult = await db.query(`SELECT COUNT(*) FROM hostels h ${where}`, params);
  const total = parseInt(countResult.rows[0].count, 10);

  params.push(limit, offset);
  const result = await db.query(
    `SELECT h.id, h.name, h.address, h.city, h.area, h.rating, h.total_reviews, h.images, h.amenities
     FROM hostels h ${where}
     ORDER BY h.rating DESC, h.created_at DESC
     LIMIT $${i++} OFFSET $${i}`,
    params
  );

  let hostels = await Promise.all(
    result.rows.map(async (h) => ({
      id: h.id,
      name: h.name,
      address: h.address,
      city: h.city,
      area: h.area,
      rating: parseFloat(h.rating),
      total_reviews: h.total_reviews,
      images: h.images || [],
      amenities: h.amenities || {},
      room_types_summary: await buildRoomTypesSummary(h.id),
    }))
  );

  if (min_price) {
    const min = parseFloat(min_price);
    hostels = hostels.filter((h) =>
      Object.values(h.room_types_summary).some((rt) => rt.min_price >= min)
    );
  }

  return apiResponse(res, {
    data: { hostels },
    meta: { page, limit, total, pages: Math.ceil(total / limit) },
  });
};

exports.searchHostels = async (req, res) => {
  const { page, limit, offset } = paginate(req.query.page, req.query.limit);
  const {
    region_id, district_id, ward_id, street_id, house_number,
    q, available_only, min_price, max_price,
  } = req.query;

  const conditions = ['h.is_active = TRUE'];
  let params = [];
  const loc = buildLocationFilter('h', {
    region_id, district_id, ward_id, street_id, house_number,
  }, params);
  conditions.push(...loc.conditions);
  params = loc.params;
  let i = loc.nextIndex;

  if (q) {
    conditions.push(`(
      h.name ILIKE $${i} OR h.address ILIKE $${i}
      OR h.location_path ILIKE $${i} OR h.nearest_landmark ILIKE $${i}
    )`);
    params.push(`%${q}%`);
    i++;
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const countResult = await db.query(`SELECT COUNT(*) FROM hostels h ${where}`, params);
  let total = parseInt(countResult.rows[0].count, 10);

  params.push(limit, offset);
  const result = await db.query(
    `SELECT h.*
     FROM hostels h ${where}
     ORDER BY h.rating DESC, h.created_at DESC
     LIMIT $${i++} OFFSET $${i}`,
    params
  );

  let hostels = await Promise.all(
    result.rows.map(async (h) => {
      const avail = await getHostelAvailabilityMeta(h.id);
      const location = await getLocationLabels(db, {
        region_id: h.region_id,
        district_id: h.district_id,
        ward_id: h.ward_id,
        street_id: h.street_id,
        house_number: h.house_number,
        nearest_landmark: h.nearest_landmark,
      });
      return {
        id: h.id,
        name: h.name,
        location,
        availability_status: avail.availability_status,
        available_rooms: avail.available_rooms,
        price_range: avail.price_range,
        rating: parseFloat(h.rating),
        total_reviews: h.total_reviews,
        images: h.images || [],
      };
    })
  );

  if (available_only === 'true') {
    hostels = hostels.filter((h) => h.availability_status !== 'FULL');
    total = hostels.length;
  }
  if (min_price) {
    const min = parseFloat(min_price);
    hostels = hostels.filter((h) => h.price_range.min != null && h.price_range.min >= min);
  }
  if (max_price) {
    const max = parseFloat(max_price);
    hostels = hostels.filter((h) => h.price_range.max != null && h.price_range.max <= max);
  }

  const filtersApplied = await getLocationLabels(db, {
    region_id, district_id, ward_id, street_id, house_number,
  });

  return apiResponse(res, {
    data: hostels,
    meta: {
      filters_applied: {
        region: filtersApplied.region?.name_sw || null,
        district: filtersApplied.district?.name_sw || null,
        ward: filtersApplied.ward?.name_sw || null,
        street: filtersApplied.street?.name_sw || null,
        house_number: house_number || null,
      },
      pagination: { page, limit, total, total_pages: Math.ceil(total / limit) },
    },
  });
};

exports.searchHostelsAdvanced = async (req, res) => {
  const q = (req.query.q || '').trim();
  if (q.length < 2) {
    return apiResponse(res, { status: 400, success: false, message: 'Query min 2 characters' });
  }

  const result = await db.query(
    `SELECT h.id, h.name, h.location_path, h.location_search_vector,
            ts_rank(h.location_search_vector, plainto_tsquery('simple', $1)) AS match_score,
            (SELECT COALESCE(SUM(GREATEST(capacity - current_occupancy, 0)), 0)
             FROM hostel_rooms WHERE hostel_id = h.id AND is_active = TRUE) AS available_rooms
     FROM hostels h
     WHERE h.is_active = TRUE
       AND h.location_search_vector @@ plainto_tsquery('simple', $1)
     ORDER BY match_score DESC
     LIMIT 20`,
    [q]
  );

  const results = result.rows.map((row) => ({
    id: row.id,
    name: row.name,
    match_score: parseFloat(row.match_score),
    location: row.location_path || '',
    available: parseInt(row.available_rooms, 10) > 0,
  }));

  return apiResponse(res, {
    data: { search_query: q, results },
  });
};

exports.getHostel = async (req, res) => {
  const hostelResult = await db.query('SELECT * FROM hostels WHERE id = $1 AND is_active = TRUE', [
    req.params.id,
  ]);
  if (!hostelResult.rows.length) {
    return apiResponse(res, { status: 404, success: false, message: 'Hostel not found' });
  }
  const h = hostelResult.rows[0];

  const roomsResult = await db.query(
    'SELECT * FROM hostel_rooms WHERE hostel_id = $1 AND is_active = TRUE ORDER BY sort_order, room_number',
    [req.params.id]
  );

  const location = await getLocationLabels(db, {
    region_id: h.region_id,
    district_id: h.district_id,
    ward_id: h.ward_id,
    street_id: h.street_id,
    house_number: h.house_number,
    nearest_landmark: h.nearest_landmark,
  });

  return apiResponse(res, {
    data: {
      hostel: {
        id: h.id,
        name: h.name,
        description: h.description,
        address: h.address,
        latitude: parseFloat(h.latitude),
        longitude: parseFloat(h.longitude),
        city: h.city,
        area: h.area,
        location,
        contact_phone: h.contact_phone,
        contact_email: h.contact_email,
        rating: parseFloat(h.rating),
        total_reviews: h.total_reviews,
        images: h.images || [],
        amenities: h.amenities || {},
        rules: h.rules,
      },
      rooms: roomsResult.rows.map(formatRoom),
    },
  });
};

exports.createHostel = async (req, res) => {
  const {
    name, description, address, latitude, longitude, city, area,
    contact_phone, contact_email, amenities, rules, images,
    region_id, district_id, ward_id, street_id, house_number, nearest_landmark,
  } = req.body;
  const slug = `${slugify(name)}-${Date.now()}`;

  const result = await db.query(
    `INSERT INTO hostels (owner_id, name, slug, description, address, latitude, longitude,
      city, area, contact_phone, contact_email, amenities, rules, images,
      region_id, district_id, ward_id, street_id, house_number, nearest_landmark)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20) RETURNING *`,
    [
      req.userId, name, slug, description, address, latitude, longitude,
      city, area, contact_phone, contact_email,
      JSON.stringify(amenities || {}), rules, images || [],
      region_id || null, district_id || null, ward_id || null, street_id || null,
      house_number || null, nearest_landmark || null,
    ]
  );

  return apiResponse(res, { status: 201, data: result.rows[0], message: 'Hostel created' });
};

exports.getHostelRooms = async (req, res) => {
  const { room_type } = req.query;
  const params = [req.params.id];
  let sql = 'SELECT * FROM hostel_rooms WHERE hostel_id = $1 AND is_active = TRUE';
  if (room_type) {
    sql += ' AND room_type = $2';
    params.push(room_type);
  }
  sql += ' ORDER BY sort_order, room_number';

  const result = await db.query(sql, params);
  return apiResponse(res, { data: { rooms: result.rows.map(formatRoom) } });
};

exports.addRoom = async (req, res) => {
  const hostel = await db.query('SELECT id FROM hostels WHERE id = $1 AND owner_id = $2', [
    req.params.id, req.userId,
  ]);
  if (!hostel.rows.length) {
    return apiResponse(res, { status: 404, success: false, message: 'Hostel not found' });
  }

  const {
    room_number, room_type, name, description, price_per_month, deposit_amount,
    capacity, size_sqm, floor_number, has_private_bathroom, has_balcony, amenities, images,
  } = req.body;

  if (!ROOM_TYPES.includes(room_type)) {
    return apiResponse(res, { status: 400, success: false, message: 'Invalid room_type' });
  }

  const result = await db.query(
    `INSERT INTO hostel_rooms (
      hostel_id, room_number, room_type, name, description, price_per_month, deposit_amount,
      capacity, size_sqm, floor_number, has_private_bathroom, has_balcony, amenities, images
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) RETURNING *`,
    [
      req.params.id, room_number, room_type, name, description, price_per_month,
      deposit_amount || price_per_month, capacity, size_sqm, floor_number,
      has_private_bathroom || false, has_balcony || false,
      JSON.stringify(amenities || {}), images || [],
    ]
  );

  return apiResponse(res, { status: 201, data: formatRoom(result.rows[0]), message: 'Room added' });
};

exports.getRoomAvailability = async (req, res) => {
  const { start_date, end_date } = req.query;
  const start = start_date || new Date().toISOString().slice(0, 10);
  const end = end_date || new Date(Date.now() + 180 * 86400000).toISOString().slice(0, 10);

  const roomResult = await db.query('SELECT * FROM hostel_rooms WHERE id = $1', [req.params.id]);
  if (!roomResult.rows.length) {
    return apiResponse(res, { status: 404, success: false, message: 'Room not found' });
  }
  const room = roomResult.rows[0];

  const result = await db.query(
    `SELECT available_date, available_beds, is_fully_booked FROM room_availability
     WHERE room_id = $1 AND available_date BETWEEN $2 AND $3
     ORDER BY available_date`,
    [req.params.id, start, end]
  );

  const availability = result.rows.map((row) => ({
    date: row.available_date.toISOString().slice(0, 10),
    available_beds: row.available_beds,
    is_fully_booked: row.is_fully_booked,
  }));

  return apiResponse(res, {
    data: {
      room_id: room.id,
      room_name: room.name,
      capacity: room.capacity,
      availability,
    },
  });
};

exports.updateRoomAvailability = async (req, res) => {
  const roomResult = await db.query(
    `SELECT r.* FROM hostel_rooms r
     JOIN hostels h ON h.id = r.hostel_id
     WHERE r.id = $1 AND h.owner_id = $2`,
    [req.params.id, req.userId]
  );
  if (!roomResult.rows.length) {
    return apiResponse(res, { status: 403, success: false, message: 'Not authorized' });
  }

  const { updates } = req.body;
  if (!Array.isArray(updates)) {
    return apiResponse(res, { status: 400, success: false, message: 'updates array required' });
  }

  for (const u of updates) {
    const isFullyBooked = u.is_fully_booked ?? u.available_beds === 0;
    await db.query(
      `INSERT INTO room_availability (room_id, available_date, available_beds, is_fully_booked)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (room_id, available_date)
       DO UPDATE SET available_beds = $3, is_fully_booked = $4`,
      [req.params.id, u.date, u.available_beds, isFullyBooked]
    );
  }

  return apiResponse(res, { message: 'Availability updated' });
};

async function checkBookingOverlap(roomId, checkIn, checkOut, bedsNeeded) {
  const overlap = await db.query(
    `SELECT id FROM hostel_bookings
     WHERE room_id = $1 AND status NOT IN ('cancelled', 'checked_out')
     AND check_in < $3 AND check_out > $2`,
    [roomId, checkIn, checkOut]
  );
  if (overlap.rows.length) return 'Room has overlapping booking';

  const roomResult = await db.query('SELECT * FROM hostel_rooms WHERE id = $1', [roomId]);
  const room = roomResult.rows[0];
  const freeBeds = room.capacity - room.current_occupancy;
  if (bedsNeeded > freeBeds) return `Only ${freeBeds} bed(s) available`;

  const dates = eachDateInRange(checkIn, checkOut);
  for (const date of dates) {
    const avail = await db.query(
      'SELECT available_beds, is_fully_booked FROM room_availability WHERE room_id = $1 AND available_date = $2',
      [roomId, date]
    );
    if (avail.rows.length) {
      const row = avail.rows[0];
      if (row.is_fully_booked || row.available_beds < bedsNeeded) {
        return `Not enough beds on ${date}`;
      }
    }
  }
  return null;
}

exports.createHostelBooking = async (req, res) => {
  const {
    room_id, check_in, check_out, number_of_beds = 1,
    tenant_name, tenant_phone, tenant_email,
  } = req.body;

  const roomResult = await db.query(
    `SELECT r.*, h.name AS hostel_name FROM hostel_rooms r
     JOIN hostels h ON h.id = r.hostel_id
     WHERE r.id = $1 AND r.is_active = TRUE`,
    [room_id]
  );
  if (!roomResult.rows.length) {
    return apiResponse(res, { status: 404, success: false, message: 'Room not found' });
  }
  const room = roomResult.rows[0];

  const checkIn = new Date(check_in);
  const checkOut = new Date(check_out);
  if (checkIn <= new Date()) {
    return apiResponse(res, { status: 400, success: false, message: 'check_in must be future' });
  }
  if (checkOut <= checkIn) {
    return apiResponse(res, { status: 400, success: false, message: 'check_out must be after check_in' });
  }

  const months = monthsBetween(check_in, check_out);
  if (months < 1 || months > 24) {
    return apiResponse(res, { status: 400, success: false, message: 'Stay must be 1–24 months' });
  }

  const overlapError = await checkBookingOverlap(room_id, check_in, check_out, number_of_beds);
  if (overlapError) {
    return apiResponse(res, { status: 400, success: false, message: overlapError });
  }

  const pricePerMonth = parseFloat(room.price_per_month);
  const totalRent = pricePerMonth * number_of_beds * months;
  const depositRequired = (parseFloat(room.deposit_amount) || pricePerMonth) * number_of_beds;
  const bookingId = uuidv4();
  const bookingNumber = generateBookingNumber();

  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    await client.query(
      `INSERT INTO hostel_bookings (
        id, room_id, tenant_id, booking_number, check_in, check_out,
        number_of_beds, total_rent, deposit_paid, status
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'pending')`,
      [bookingId, room_id, req.userId, bookingNumber, check_in, check_out, number_of_beds, totalRent, depositRequired]
    );

    await client.query(
      'UPDATE hostel_rooms SET current_occupancy = current_occupancy + $1, updated_at = NOW() WHERE id = $2',
      [number_of_beds, room_id]
    );

    const dates = eachDateInRange(check_in, check_out);
    for (const date of dates) {
      await client.query(
        `INSERT INTO room_availability (room_id, available_date, available_beds, is_fully_booked)
         VALUES ($1, $2, GREATEST(0, $3 - $4), ($3 - $4) <= 0)
         ON CONFLICT (room_id, available_date)
         DO UPDATE SET
           available_beds = GREATEST(0, room_availability.available_beds - $4),
           is_fully_booked = (room_availability.available_beds - $4) <= 0`,
        [room_id, date, room.capacity, number_of_beds]
      );
    }

    const dueDate = new Date(check_in);
    for (let m = 0; m < months; m++) {
      const paymentMonth = new Date(dueDate);
      paymentMonth.setMonth(paymentMonth.getMonth() + m);
      const monthStart = new Date(paymentMonth.getFullYear(), paymentMonth.getMonth(), 1);
      await client.query(
        `INSERT INTO rent_payments (booking_id, payment_month, amount, due_date, status)
         VALUES ($1, $2, $3, $4, 'pending')`,
        [bookingId, monthStart.toISOString().slice(0, 10), pricePerMonth * number_of_beds, monthStart.toISOString().slice(0, 10)]
      );
    }

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }

  return apiResponse(res, {
    status: 201,
    data: {
      booking_id: bookingId,
      booking_number: bookingNumber,
      room_id,
      room_name: room.name,
      hostel_name: room.hostel_name,
      check_in,
      check_out,
      number_of_beds,
      total_rent: totalRent,
      deposit_required: depositRequired,
      total_upfront: totalRent + depositRequired,
      payment_link: `/payments/initiate/${bookingId}`,
      tenant_name,
      tenant_phone,
      tenant_email,
    },
    message: 'Booking created',
  });
};

exports.getMyBookings = async (req, res) => {
  const result = await db.query(
    `SELECT b.*, r.name AS room_name, r.room_number, h.name AS hostel_name
     FROM hostel_bookings b
     JOIN hostel_rooms r ON r.id = b.room_id
     JOIN hostels h ON h.id = r.hostel_id
     WHERE b.tenant_id = $1
     ORDER BY b.created_at DESC`,
    [req.userId]
  );
  return apiResponse(res, { data: { bookings: result.rows } });
};

exports.getMyRooms = async (req, res) => {
  const result = await db.query(
    `SELECT r.*, h.name AS hostel_name
     FROM hostel_rooms r
     JOIN hostels h ON h.id = r.hostel_id
     WHERE h.owner_id = $1
     ORDER BY h.name, r.sort_order, r.room_number`,
    [req.userId]
  );
  return apiResponse(res, { data: { rooms: result.rows.map(formatRoom) } });
};

exports.updateBookingStatus = async (req, res) => {
  const { status } = req.body;
  const allowed = ['pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled'];
  if (!allowed.includes(status)) {
    return apiResponse(res, { status: 400, success: false, message: 'Invalid status' });
  }

  const booking = await db.query(
    `SELECT b.* FROM hostel_bookings b
     JOIN hostel_rooms r ON r.id = b.room_id
     JOIN hostels h ON h.id = r.hostel_id
     WHERE b.id = $1 AND (h.owner_id = $2 OR b.tenant_id = $2)`,
    [req.params.id, req.userId]
  );
  if (!booking.rows.length) {
    return apiResponse(res, { status: 404, success: false, message: 'Booking not found' });
  }

  const result = await db.query(
    'UPDATE hostel_bookings SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
    [status, req.params.id]
  );

  if (status === 'cancelled') {
    const b = booking.rows[0];
    await db.query(
      'UPDATE hostel_rooms SET current_occupancy = GREATEST(0, current_occupancy - $1) WHERE id = $2',
      [b.number_of_beds, b.room_id]
    );
  }

  return apiResponse(res, { data: result.rows[0], message: 'Status updated' });
};

exports.payRent = async (req, res) => {
  const { payment_month, provider = 'mpesa', phone } = req.body;
  const bookingId = req.params.id;

  const rentResult = await db.query(
    `SELECT rp.*, b.tenant_id FROM rent_payments rp
     JOIN hostel_bookings b ON b.id = rp.booking_id
     WHERE rp.booking_id = $1 AND rp.payment_month = $2 AND b.tenant_id = $3`,
    [bookingId, payment_month, req.userId]
  );
  if (!rentResult.rows.length) {
    return apiResponse(res, { status: 404, success: false, message: 'Rent payment not found' });
  }
  const rent = rentResult.rows[0];
  if (rent.status === 'paid') {
    return apiResponse(res, { status: 400, success: false, message: 'Already paid' });
  }

  const paymentId = uuidv4();
  await db.query(
    `INSERT INTO payments (id, user_id, amount, provider, status, payment_method_type)
     VALUES ($1, $2, $3, $4, 'pending', 'mobile_money')`,
    [paymentId, req.userId, rent.amount, provider]
  );

  await db.query(
    `UPDATE rent_payments SET payment_id = $1, status = 'paid', paid_date = CURRENT_DATE
     WHERE id = $2`,
    [paymentId, rent.id]
  );

  return apiResponse(res, {
    data: {
      payment_id: paymentId,
      amount: parseFloat(rent.amount),
      provider,
      phone,
      status: 'pending',
      message: `STK push sent to ${phone || 'your phone'}`,
    },
  });
};
