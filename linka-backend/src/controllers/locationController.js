const db = require('../config/database');
const { apiResponse } = require('../utils/helpers');

exports.getRegions = async (_req, res) => {
  const result = await db.query(
    `SELECT r.id, r.code, r.name, r.name_sw, r.capital,
            (SELECT COUNT(*)::int FROM districts d WHERE d.region_id = r.id) AS district_count
     FROM regions r
     WHERE r.status = 'active'
     ORDER BY r.code`
  );
  return apiResponse(res, { data: result.rows });
};

exports.getDistrictsByRegion = async (req, res) => {
  const region = await db.query('SELECT id, name, name_sw FROM regions WHERE id = $1', [req.params.region_id]);
  if (!region.rows.length) {
    return apiResponse(res, { status: 404, success: false, message: 'Region not found' });
  }

  const result = await db.query(
    `SELECT d.id, d.code, d.name, d.name_sw, d.district_type,
            (SELECT COUNT(*)::int FROM wards w WHERE w.district_id = d.id) AS ward_count
     FROM districts d
     WHERE d.region_id = $1 AND d.status = 'active'
     ORDER BY d.name`,
    [req.params.region_id]
  );

  return apiResponse(res, {
    data: result.rows,
    meta: { region: region.rows[0] },
  });
};

exports.getWardsByDistrict = async (req, res) => {
  const district = await db.query('SELECT id, name, name_sw FROM districts WHERE id = $1', [req.params.district_id]);
  if (!district.rows.length) {
    return apiResponse(res, { status: 404, success: false, message: 'District not found' });
  }

  const result = await db.query(
    `SELECT w.id, w.code, w.name, w.name_sw, w.postal_code,
            (SELECT COUNT(*)::int FROM streets s WHERE s.ward_id = w.id) AS street_count
     FROM wards w
     WHERE w.district_id = $1 AND w.status = 'active'
     ORDER BY w.name`,
    [req.params.district_id]
  );

  return apiResponse(res, {
    data: result.rows,
    meta: { district: district.rows[0] },
  });
};

exports.getStreetsByWard = async (req, res) => {
  const ward = await db.query('SELECT id, name, name_sw FROM wards WHERE id = $1', [req.params.ward_id]);
  if (!ward.rows.length) {
    return apiResponse(res, { status: 404, success: false, message: 'Ward not found' });
  }

  const result = await db.query(
    `SELECT id, name, name_sw, street_type
     FROM streets
     WHERE ward_id = $1 AND status = 'active'
     ORDER BY name`,
    [req.params.ward_id]
  );

  return apiResponse(res, {
    data: result.rows,
    meta: { ward: ward.rows[0] },
  });
};

exports.searchLocations = async (req, res) => {
  const q = (req.query.q || '').trim();
  if (q.length < 2) {
    return apiResponse(res, { status: 400, success: false, message: 'Query min 2 characters' });
  }
  const pattern = `%${q}%`;

  const [regions, districts, wards, streets] = await Promise.all([
    db.query(
      `SELECT id, name, name_sw, 'region' AS type FROM regions
       WHERE name ILIKE $1 OR name_sw ILIKE $1 LIMIT 10`,
      [pattern]
    ),
    db.query(
      `SELECT d.id, d.name, d.name_sw, 'district' AS type, r.name_sw AS parent
       FROM districts d JOIN regions r ON r.id = d.region_id
       WHERE d.name ILIKE $1 OR d.name_sw ILIKE $1 LIMIT 15`,
      [pattern]
    ),
    db.query(
      `SELECT w.id, w.name, w.name_sw, w.postal_code, 'ward' AS type, d.name_sw AS parent
       FROM wards w JOIN districts d ON d.id = w.district_id
       WHERE w.name ILIKE $1 OR w.name_sw ILIKE $1 OR w.postal_code ILIKE $1 LIMIT 15`,
      [pattern]
    ),
    db.query(
      `SELECT s.id, s.name, s.name_sw, 'street' AS type, w.name_sw AS parent
       FROM streets s JOIN wards w ON w.id = s.ward_id
       WHERE s.name ILIKE $1 OR s.name_sw ILIKE $1 LIMIT 15`,
      [pattern]
    ),
  ]);

  return apiResponse(res, {
    data: {
      query: q,
      results: {
        regions: regions.rows,
        districts: districts.rows,
        wards: wards.rows,
        streets: streets.rows,
      },
    },
  });
};
