const { v4: uuidv4 } = require('uuid');
const db = require('../config/database');
const { slugify, paginate, apiResponse } = require('../utils/helpers');
const { getLocationLabels, buildLocationFilter } = require('../utils/locationHelpers');
const { monthsBetween } = require('../utils/housingHelpers');

const PROPERTY_TYPES = ['house', 'apartment', 'villa', 'studio'];

exports.listProperties = async (req, res) => {
  const { page, limit, offset } = paginate(req.query.page, req.query.limit);
  const {
    city, min_price, max_price, bedrooms, property_type, q,
    region_id, district_id, ward_id, street_id,
  } = req.query;

  const conditions = ['p.is_active = TRUE'];
  const params = [];
  let i = 1;

  if (city) {
    conditions.push(`p.city ILIKE $${i++}`);
    params.push(`%${city}%`);
  }
  if (q) {
    conditions.push(`(p.title ILIKE $${i} OR p.address ILIKE $${i} OR p.location_path ILIKE $${i})`);
    params.push(`%${q}%`);
    i++;
  }

  const loc = buildLocationFilter('p', { region_id, district_id, ward_id, street_id }, params);
  conditions.push(...loc.conditions);
  i = loc.nextIndex;
  if (min_price) {
    conditions.push(`p.price_per_month >= $${i++}`);
    params.push(parseFloat(min_price));
  }
  if (max_price) {
    conditions.push(`p.price_per_month <= $${i++}`);
    params.push(parseFloat(max_price));
  }
  if (bedrooms) {
    conditions.push(`p.bedrooms >= $${i++}`);
    params.push(parseInt(bedrooms, 10));
  }
  if (property_type) {
    conditions.push(`p.property_type = $${i++}`);
    params.push(property_type);
  }

  const where = `WHERE ${conditions.join(' AND ')}`;
  const countResult = await db.query(`SELECT COUNT(*) FROM properties p ${where}`, params);
  const total = parseInt(countResult.rows[0].count, 10);

  params.push(limit, offset);
  const result = await db.query(
    `SELECT p.id, p.property_type, p.title, p.price_per_month, p.bedrooms, p.bathrooms,
            p.size_sqm, p.is_furnished, p.images, p.address, p.latitude, p.longitude,
            p.city, p.area, p.status
     FROM properties p ${where}
     ORDER BY p.created_at DESC
     LIMIT $${i++} OFFSET $${i}`,
    params
  );

  const properties = result.rows.map((p) => ({
    id: p.id,
    type: p.property_type,
    title: p.title,
    price_per_month: parseFloat(p.price_per_month),
    bedrooms: p.bedrooms,
    bathrooms: p.bathrooms,
    size_sqm: p.size_sqm ? parseFloat(p.size_sqm) : null,
    is_furnished: p.is_furnished,
    images: p.images || [],
    location: { address: p.address, lat: parseFloat(p.latitude), lng: parseFloat(p.longitude), city: p.city, area: p.area },
    status: p.status,
  }));

  return apiResponse(res, {
    data: { properties },
    meta: { page, limit, total, pages: Math.ceil(total / limit) },
  });
};

exports.searchProperties = async (req, res) => {
  const { page, limit, offset } = paginate(req.query.page, req.query.limit);
  const {
    region_id, district_id, ward_id, street_id, house_number,
    q, min_price, max_price, bedrooms, property_type,
  } = req.query;

  const conditions = ['p.is_active = TRUE'];
  let params = [];
  const loc = buildLocationFilter('p', {
    region_id, district_id, ward_id, street_id, house_number,
  }, params);
  conditions.push(...loc.conditions);
  params = loc.params;
  let i = loc.nextIndex;

  if (q) {
    conditions.push(`(
      p.title ILIKE $${i} OR p.address ILIKE $${i}
      OR p.location_path ILIKE $${i} OR p.nearest_landmark ILIKE $${i}
    )`);
    params.push(`%${q}%`);
    i++;
  }
  if (min_price) {
    conditions.push(`p.price_per_month >= $${i++}`);
    params.push(parseFloat(min_price));
  }
  if (max_price) {
    conditions.push(`p.price_per_month <= $${i++}`);
    params.push(parseFloat(max_price));
  }
  if (bedrooms) {
    conditions.push(`p.bedrooms >= $${i++}`);
    params.push(parseInt(bedrooms, 10));
  }
  if (property_type) {
    conditions.push(`p.property_type = $${i++}`);
    params.push(property_type);
  }

  const where = `WHERE ${conditions.join(' AND ')}`;
  const countResult = await db.query(`SELECT COUNT(*) FROM properties p ${where}`, params);
  const total = parseInt(countResult.rows[0].count, 10);

  params.push(limit, offset);
  const result = await db.query(
    `SELECT p.* FROM properties p ${where}
     ORDER BY p.created_at DESC
     LIMIT $${i++} OFFSET $${i}`,
    params
  );

  const properties = await Promise.all(
    result.rows.map(async (p) => {
      const location = await getLocationLabels(db, {
        region_id: p.region_id,
        district_id: p.district_id,
        ward_id: p.ward_id,
        street_id: p.street_id,
        house_number: p.house_number,
        nearest_landmark: p.nearest_landmark,
      });
      return {
        id: p.id,
        type: p.property_type,
        title: p.title,
        price_per_month: parseFloat(p.price_per_month),
        bedrooms: p.bedrooms,
        bathrooms: p.bathrooms,
        status: p.status,
        location,
      };
    })
  );

  const filtersApplied = await getLocationLabels(db, {
    region_id, district_id, ward_id, street_id, house_number,
  });

  return apiResponse(res, {
    data: properties,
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

exports.searchPropertiesAdvanced = async (req, res) => {
  const q = (req.query.q || '').trim();
  if (q.length < 2) {
    return apiResponse(res, { status: 400, success: false, message: 'Query min 2 characters' });
  }

  const result = await db.query(
    `SELECT p.id, p.title, p.location_path, p.status,
            ts_rank(p.location_search_vector, plainto_tsquery('simple', $1)) AS match_score
     FROM properties p
     WHERE p.is_active = TRUE
       AND p.location_search_vector @@ plainto_tsquery('simple', $1)
     ORDER BY match_score DESC
     LIMIT 20`,
    [q]
  );

  return apiResponse(res, {
    data: {
      search_query: q,
      results: result.rows.map((row) => ({
        id: row.id,
        title: row.title,
        match_score: parseFloat(row.match_score),
        location: row.location_path || '',
        available: row.status === 'available',
      })),
    },
  });
};

exports.getProperty = async (req, res) => {
  const result = await db.query(
    `SELECT p.*, u.full_name AS landlord_name, u.phone AS landlord_phone
     FROM properties p
     LEFT JOIN users u ON u.id = p.landlord_id
     WHERE p.id = $1 AND p.is_active = TRUE`,
    [req.params.id]
  );
  if (!result.rows.length) {
    return apiResponse(res, { status: 404, success: false, message: 'Property not found' });
  }
  const p = result.rows[0];
  const deposit = parseFloat(p.price_per_month) * (p.deposit_months || 1);
  const hierarchy = await getLocationLabels(db, {
    region_id: p.region_id,
    district_id: p.district_id,
    ward_id: p.ward_id,
    street_id: p.street_id,
    house_number: p.house_number,
    nearest_landmark: p.nearest_landmark,
  });
  return apiResponse(res, {
    data: {
      id: p.id,
      type: p.property_type,
      title: p.title,
      description: p.description,
      price_per_month: parseFloat(p.price_per_month),
      deposit_required: deposit,
      deposit_months: p.deposit_months,
      minimum_stay_months: p.minimum_stay_months,
      bedrooms: p.bedrooms,
      bathrooms: p.bathrooms,
      size_sqm: p.size_sqm ? parseFloat(p.size_sqm) : null,
      is_furnished: p.is_furnished,
      has_parking: p.has_parking,
      has_security: p.has_security,
      has_water_tank: p.has_water_tank,
      has_solar: p.has_solar,
      images: p.images || [],
      location: {
        address: p.address,
        lat: parseFloat(p.latitude),
        lng: parseFloat(p.longitude),
        city: p.city,
        area: p.area,
        ...hierarchy,
      },
      status: p.status,
      landlord: { name: p.landlord_name, phone: p.landlord_phone },
    },
  });
};

exports.createProperty = async (req, res) => {
  const {
    property_type, title, description, address, latitude, longitude, city, area,
    bedrooms, bathrooms, size_sqm, price_per_month, deposit_months, minimum_stay_months,
    is_furnished, has_parking, has_security, has_water_tank, has_solar, images,
    region_id, district_id, ward_id, street_id, house_number, nearest_landmark,
  } = req.body;

  if (!PROPERTY_TYPES.includes(property_type)) {
    return apiResponse(res, { status: 400, success: false, message: 'Invalid property_type' });
  }
  if (price_per_month < 50000 || price_per_month > 5000000) {
    return apiResponse(res, { status: 400, success: false, message: 'price_per_month must be 50,000–5,000,000' });
  }

  const slug = `${slugify(title)}-${Date.now()}`;
  const result = await db.query(
    `INSERT INTO properties (
      landlord_id, property_type, title, slug, description, address, latitude, longitude,
      city, area, bedrooms, bathrooms, size_sqm, price_per_month, deposit_months,
      minimum_stay_months, is_furnished, has_parking, has_security, has_water_tank, has_solar, images,
      region_id, district_id, ward_id, street_id, house_number, nearest_landmark
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27,$28)
    RETURNING *`,
    [
      req.userId, property_type, title, slug, description, address, latitude, longitude,
      city, area, bedrooms, bathrooms, size_sqm, price_per_month,
      deposit_months || 1, minimum_stay_months || 1,
      is_furnished || false, has_parking || false, has_security || false,
      has_water_tank || false, has_solar || false, images || [],
      region_id || null, district_id || null, ward_id || null, street_id || null,
      house_number || null, nearest_landmark || null,
    ]
  );

  return apiResponse(res, { status: 201, data: result.rows[0], message: 'Property created' });
};

exports.updateProperty = async (req, res) => {
  const existing = await db.query('SELECT * FROM properties WHERE id = $1 AND landlord_id = $2', [
    req.params.id, req.userId,
  ]);
  if (!existing.rows.length) {
    return apiResponse(res, { status: 404, success: false, message: 'Property not found' });
  }

  const fields = [
    'title', 'description', 'address', 'latitude', 'longitude', 'city', 'area',
    'bedrooms', 'bathrooms', 'size_sqm', 'price_per_month', 'deposit_months',
    'minimum_stay_months', 'is_furnished', 'has_parking', 'has_security',
    'has_water_tank', 'has_solar', 'images', 'status',
  ];
  const updates = [];
  const values = [];
  let idx = 1;
  for (const f of fields) {
    if (req.body[f] !== undefined) {
      updates.push(`${f} = $${idx++}`);
      values.push(req.body[f]);
    }
  }
  if (!updates.length) {
    return apiResponse(res, { status: 400, success: false, message: 'No fields to update' });
  }
  updates.push('updated_at = NOW()');
  values.push(req.params.id);

  const result = await db.query(
    `UPDATE properties SET ${updates.join(', ')} WHERE id = $${idx} RETURNING *`,
    values
  );
  return apiResponse(res, { data: result.rows[0], message: 'Property updated' });
};

exports.deleteProperty = async (req, res) => {
  const result = await db.query(
    'UPDATE properties SET is_active = FALSE, updated_at = NOW() WHERE id = $1 AND landlord_id = $2 RETURNING id',
    [req.params.id, req.userId]
  );
  if (!result.rows.length) {
    return apiResponse(res, { status: 404, success: false, message: 'Property not found' });
  }
  return apiResponse(res, { message: 'Property deleted' });
};

exports.bookProperty = async (req, res) => {
  const { check_in, minimum_stay = 1, tenant_name, tenant_phone } = req.body;
  const propertyResult = await db.query(
    'SELECT * FROM properties WHERE id = $1 AND is_active = TRUE AND status = $2',
    [req.params.id, 'available']
  );
  if (!propertyResult.rows.length) {
    return apiResponse(res, { status: 400, success: false, message: 'Property not available' });
  }

  const property = propertyResult.rows[0];
  const checkIn = new Date(check_in);
  if (checkIn <= new Date()) {
    return apiResponse(res, { status: 400, success: false, message: 'check_in must be a future date' });
  }

  const stayMonths = Math.max(minimum_stay, property.minimum_stay_months || 1);
  const checkOut = new Date(checkIn);
  checkOut.setMonth(checkOut.getMonth() + stayMonths);

  const monthlyRent = parseFloat(property.price_per_month);
  const depositRequired = monthlyRent * (property.deposit_months || 1);
  const bookingId = uuidv4();

  await db.query(
    `INSERT INTO rental_bookings (id, property_id, tenant_id, check_in, check_out, monthly_rent, deposit_paid, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending')`,
    [bookingId, property.id, req.userId, check_in, checkOut.toISOString().slice(0, 10), monthlyRent, depositRequired]
  );

  return apiResponse(res, {
    status: 201,
    data: {
      booking_id: bookingId,
      property_id: property.id,
      monthly_rent: monthlyRent,
      deposit_required: depositRequired,
      total_upfront: monthlyRent + depositRequired,
      lease_agreement: `/leases/${bookingId}.pdf`,
      tenant_name,
      tenant_phone,
    },
    message: 'Booking request submitted',
  });
};
