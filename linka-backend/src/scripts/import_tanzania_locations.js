/**
 * Import Tanzania regions, districts, wards (Kijacode GeoJSON)
 * and streets + ward postcodes (mtaa CSV — aligned with tanzaniapostcode.com).
 *
 * Usage: node src/scripts/import_tanzania_locations.js
 */
require('dotenv').config();

const fs = require('fs');
const path = require('path');
const { pool } = require('../config/database');

const DATA_DIR = path.join(__dirname, '../data');
const MTAA_FILES = [
  'arusha', 'dar-es-salaam', 'dodoma', 'geita', 'iringa', 'kagera', 'katavi',
  'kigoma', 'kilimanjaro', 'lindi', 'manyara', 'mara', 'mbeya', 'morogoro',
  'mtwara', 'mwanza', 'njombe', 'pwani', 'rukwa', 'ruvuma', 'shinyanga',
  'simiyu', 'singida', 'songwe', 'tabora', 'tanga',
];

const REGION_CODES = {
  Arusha: '01',
  'Dar es Salaam': '02',
  Dodoma: '03',
  Geita: '04',
  Iringa: '05',
  Kagera: '06',
  'Pemba Kaskazini': '07',
  'Kaskazini Pemba': '07',
  'Unguja Kaskazini': '08',
  'Kaskazini Unguja': '08',
  Katavi: '09',
  Kigoma: '10',
  Kilimanjaro: '11',
  'Pemba Kusini': '12',
  'Kusini Pemba': '12',
  'Unguja Kusini': '13',
  'Kusini Unguja': '13',
  Lindi: '14',
  Manyara: '15',
  Mara: '16',
  Mbeya: '17',
  'Mjini Magharibi': '18',
  'Unguja Mjini Magharibi': '18',
  Morogoro: '19',
  Mtwara: '20',
  Mwanza: '21',
  Njombe: '22',
  Pwani: '23',
  Rukwa: '24',
  Ruvuma: '25',
  Shinyanga: '26',
  Simiyu: '27',
  Singida: '28',
  Songwe: '29',
  Tabora: '30',
  Tanga: '31',
};

function norm(s) {
  return (s || '')
    .toLowerCase()
    .replace(/\s+region$/i, '')
    .replace(/\s+(district|municipal|municipality|city|town|cbd|mjini)$/i, '')
    .replace(/[''`]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

function districtType(name) {
  const n = name.toLowerCase();
  if (n.includes('municipal') || n.includes('city') || n.includes('cbd')) return 'municipal';
  if (n.includes('town')) return 'city';
  return 'district';
}

function cleanDistrictName(name) {
  return name
    .replace(/\s+District$/i, '')
    .replace(/\s+Municipal$/i, ' Municipal')
    .trim();
}

async function fetchMtaaCsv(file) {
  const url = `https://raw.githubusercontent.com/Kalebu/mtaa/main/locations/${file}.csv`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch ${file}.csv`);
  return res.text();
}

function parseMtaaCsv(text) {
  const lines = text.trim().split('\n').slice(1);
  const wardMeta = new Map();
  const streetsByWard = new Map();

  for (const line of lines) {
    const parts = line.split(',');
    if (parts.length < 7) continue;
    const district = parts[2].trim();
    const wardPostcode = parts[5].trim();
    const ward = parts[4].trim();
    const street = parts[6].trim();
    if (!district || !ward) continue;

    const key = `${norm(district)}|${norm(ward)}`;
    if (!wardMeta.has(key)) {
      wardMeta.set(key, { district, ward, postal_code: wardPostcode });
    }
    if (street) {
      if (!streetsByWard.has(key)) streetsByWard.set(key, new Set());
      streetsByWard.get(key).add(street);
    }
  }
  return { wardMeta, streetsByWard };
}

async function loadMtaaData() {
  const wardMeta = new Map();
  const streetsByWard = new Map();

  for (const file of MTAA_FILES) {
    process.stdout.write(`Fetching mtaa ${file}... `);
    const csv = await fetchMtaaCsv(file);
    const parsed = parseMtaaCsv(csv);
    for (const [k, v] of parsed.wardMeta) wardMeta.set(k, v);
    for (const [k, streets] of parsed.streetsByWard) {
      if (!streetsByWard.has(k)) streetsByWard.set(k, new Set());
      for (const s of streets) streetsByWard.get(k).add(s);
    }
    console.log('ok');
  }
  return { wardMeta, streetsByWard };
}

async function importLocations() {
  const regionsJson = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'regions.json'), 'utf8'));
  const districtsJson = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'districts.json'), 'utf8'));
  const wardsJson = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'wards.json'), 'utf8'));

  console.log('Loading mtaa streets & postcodes...');
  const { wardMeta, streetsByWard } = await loadMtaaData();

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    await client.query(`
      UPDATE hostels SET region_id = NULL, district_id = NULL, ward_id = NULL, street_id = NULL;
      UPDATE properties SET region_id = NULL, district_id = NULL, ward_id = NULL, street_id = NULL;
    `);
    await client.query('DELETE FROM streets');
    await client.query('DELETE FROM wards');
    await client.query('DELETE FROM districts');
    await client.query('DELETE FROM regions');

    const regionIdByName = new Map();
    let codeIdx = 0;
    const regionFeatures = regionsJson.features || [];
    for (const f of regionFeatures) {
      const name = f.properties.region;
      const code = REGION_CODES[name] || String(++codeIdx).padStart(2, '0');
      const res = await client.query(
        `INSERT INTO regions (code, name, name_sw, capital)
         VALUES ($1, $2, $2, $2) RETURNING id`,
        [code, name]
      );
      regionIdByName.set(norm(name), res.rows[0].id);
      regionIdByName.set(name, res.rows[0].id);
    }
    console.log(`Regions: ${regionIdByName.size / 2}`);

    const districtIdByKey = new Map();
    const districtCodeByRegion = new Map();
    for (const f of districtsJson.features || []) {
      const regionName = (f.properties.region || '').replace(/\s+Region$/i, '');
      const districtName = f.properties.District || f.properties.district;
      const regionId = regionIdByName.get(norm(regionName)) || regionIdByName.get(regionName);
      if (!regionId) {
        console.warn('Skip district, unknown region:', regionName, districtName);
        continue;
      }
      const rc = (districtCodeByRegion.get(regionId) || 0) + 1;
      districtCodeByRegion.set(regionId, rc);
      const code = String(rc).padStart(2, '0');
      const res = await client.query(
        `INSERT INTO districts (region_id, code, name, name_sw, district_type)
         VALUES ($1, $2, $3, $3, $4)
         ON CONFLICT (region_id, code) DO UPDATE SET name = EXCLUDED.name
         RETURNING id`,
        [regionId, code, districtName, districtType(districtName)]
      );
      districtIdByKey.set(`${norm(regionName)}|${norm(districtName)}`, res.rows[0].id);
      districtIdByKey.set(`${norm(districtName)}`, res.rows[0].id);
    }
    console.log(`Districts: ${districtsJson.features.length}`);

    const wardIdByKey = new Map();
    let wCount = 0;
    let streetCount = 0;
    let wardCodeCounter = new Map();

    for (const f of wardsJson.features || []) {
      const districtName = f.properties.District;
      const wardName = f.properties.Ward;
      const districtId = districtIdByKey.get(norm(districtName));
      if (!districtId) continue;

      const dc = (wardCodeCounter.get(districtId) || 0) + 1;
      wardCodeCounter.set(districtId, dc);
      const code = String(dc).padStart(2, '0');

      const mtaaKey = `${norm(districtName)}|${norm(wardName)}`;
      let mtaaMatch = wardMeta.get(mtaaKey);
      let streetKey = mtaaKey;
      if (!mtaaMatch) {
        const dNorm = norm(districtName);
        const wNorm = norm(wardName);
        for (const [k, v] of wardMeta) {
          if (!k.endsWith(`|${wNorm}`)) continue;
          const kDistrict = k.split('|')[0];
          if (kDistrict.includes(dNorm.slice(0, 5)) || dNorm.includes(kDistrict.slice(0, 5))) {
            mtaaMatch = v;
            streetKey = k;
            break;
          }
        }
      }
      const postal = mtaaMatch?.postal_code || null;

      const res = await client.query(
        `INSERT INTO wards (district_id, code, name, name_sw, postal_code)
         VALUES ($1, $2, $3, $3, $4)
         ON CONFLICT (district_id, code) DO UPDATE SET name = EXCLUDED.name, postal_code = EXCLUDED.postal_code
         RETURNING id`,
        [districtId, code, wardName, postal]
      );
      const wardId = res.rows[0].id;
      wardIdByKey.set(mtaaKey, wardId);
      wardIdByKey.set(`${norm(districtName)}|${norm(wardName)}`, wardId);
      wCount += 1;

      let streets = streetsByWard.get(streetKey) || streetsByWard.get(mtaaKey);
      if (!streets) {
        for (const [k, set] of streetsByWard) {
          if (k.endsWith(`|${norm(wardName)}`)) {
            streets = set;
            break;
          }
        }
      }
      if (streets) {
        for (const streetName of streets) {
          await client.query(
            `INSERT INTO streets (ward_id, name, name_sw)
             VALUES ($1, $2, $2)
             ON CONFLICT (ward_id, name) DO NOTHING`,
            [wardId, streetName]
          );
          streetCount += 1;
        }
      }
    }

    await client.query('COMMIT');
    console.log(`Wards: ${wCount}, Streets inserted: ${streetCount}`);
    console.log('Tanzania location import complete.');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

if (require.main === module) {
  importLocations()
    .then(() => pool.end())
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}

module.exports = { importLocations };
