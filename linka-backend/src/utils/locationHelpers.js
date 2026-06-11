async function getLocationLabels(db, { region_id, district_id, ward_id, street_id, house_number, nearest_landmark }) {
  let region = null;
  let district = null;
  let ward = null;
  let street = null;

  if (region_id) {
    const r = await db.query('SELECT id, name, name_sw FROM regions WHERE id = $1', [region_id]);
    region = r.rows[0] || null;
  }
  if (district_id) {
    const d = await db.query('SELECT id, name, name_sw FROM districts WHERE id = $1', [district_id]);
    district = d.rows[0] || null;
  }
  if (ward_id) {
    const w = await db.query('SELECT id, name, name_sw FROM wards WHERE id = $1', [ward_id]);
    ward = w.rows[0] || null;
  }
  if (street_id) {
    const s = await db.query('SELECT id, name, name_sw FROM streets WHERE id = $1', [street_id]);
    street = s.rows[0] || null;
  }

  const parts = [
    street?.name_sw,
    ward?.name_sw,
    district?.name_sw,
    region?.name_sw,
  ].filter(Boolean);

  const full_address = parts.join(', ');

  return {
    region: region ? { id: region.id, name: region.name, name_sw: region.name_sw } : null,
    district: district ? { id: district.id, name: district.name, name_sw: district.name_sw } : null,
    ward: ward ? { id: ward.id, name: ward.name, name_sw: ward.name_sw } : null,
    street: street ? { id: street.id, name: street.name_sw, name_sw: street.name_sw } : null,
    house_number: house_number || null,
    nearest_landmark: nearest_landmark || null,
    full_address,
  };
}

function buildLocationFilter(prefix, filters, params) {
  const conditions = [];
  let i = params.length + 1;
  const map = {
    region_id: 'region_id',
    district_id: 'district_id',
    ward_id: 'ward_id',
    street_id: 'street_id',
    house_number: 'house_number',
  };
  for (const [key, col] of Object.entries(map)) {
    if (filters[key]) {
      conditions.push(`${prefix}.${col} = $${i++}`);
      params.push(filters[key]);
    }
  }
  return { conditions, params, nextIndex: i };
}

module.exports = { getLocationLabels, buildLocationFilter };
