require('dotenv').config();

const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const { pool } = require('../config/database');



const DEMO_PHONE = '255627909023';

const DEMO_PASSWORD = 'SecurePass123';



function addDays(date, days) {

  const d = new Date(date);

  d.setDate(d.getDate() + days);

  return d.toISOString().slice(0, 10);

}



async function seedAvailability(client, roomId, capacity, occupancy) {

  const start = new Date();

  const availableBeds = Math.max(0, capacity - occupancy);

  for (let i = 0; i < 180; i++) {

    const date = addDays(start, i);

    await client.query(

      `INSERT INTO room_availability (room_id, available_date, available_beds, is_fully_booked)

       VALUES ($1, $2, $3, $4)

       ON CONFLICT (room_id, available_date) DO NOTHING`,

      [roomId, date, availableBeds, availableBeds === 0]

    );

  }

}



async function seed() {

  const password_hash = await bcrypt.hash(DEMO_PASSWORD, 12);

  const client = await pool.connect();

  try {

    const regionCount = await client.query('SELECT COUNT(*)::int AS c FROM regions');
    if (regionCount.rows[0].c < 31) {
      const { importLocations } = require('./import_tanzania_locations');
      console.log('Importing full Tanzania locations (regions, districts, wards, streets)...');
      await importLocations();
    }

    await client.query(

      `INSERT INTO users (phone, email, password_hash, full_name, role, is_verified, verification_level)

       VALUES ($1, 'demo@linka.test', $2, 'Demo User', 'admin', TRUE, 2)

       ON CONFLICT (phone) DO UPDATE SET

         password_hash = EXCLUDED.password_hash,

         role = 'admin',

         is_verified = TRUE,

         verification_level = 2,

         full_name = 'Demo User'`,

      [DEMO_PHONE, password_hash]

    );



    const user = await client.query(`SELECT id FROM users WHERE phone = $1`, [DEMO_PHONE]);

    const userId = user.rows[0]?.id;



    if (userId) {

      await client.query(

        `INSERT INTO products (seller_id, category_id, title, slug, description, price, condition, location)

         SELECT $1, 1, 'iPhone 13 Pro', 'iphone-13-pro-demo', 'Excellent condition, 128GB', 850000, 'like_new', 'Dar es Salaam'

         WHERE NOT EXISTS (SELECT 1 FROM products WHERE slug = 'iphone-13-pro-demo')`,

        [userId]

      );



      await client.query(

        `INSERT INTO properties (

          landlord_id, property_type, title, slug, description, address, latitude, longitude,

          city, area, bedrooms, bathrooms, size_sqm, price_per_month, deposit_months,

          minimum_stay_months, is_furnished, has_parking, has_security, status

        )

        SELECT $1, 'apartment', 'Modern 2BR Apartment in Kinondoni', 'modern-2br-kinondoni',

          'Spacious apartment with great view near main road', 'Kinondoni, Dar es Salaam', -6.7924, 39.2083,

          'Dar es Salaam', 'Kinondoni', 2, 2, 85, 450000, 1, 6, TRUE, TRUE, TRUE, 'available'

        WHERE NOT EXISTS (SELECT 1 FROM properties WHERE slug = 'modern-2br-kinondoni')`,

        [userId]

      );



      await client.query(

        `INSERT INTO hostels (owner_id, name, slug, description, address, latitude, longitude, city, area, contact_phone, rating, total_reviews, amenities, rules)

         SELECT $1, 'Sunshine Hostel', 'sunshine-hostel',

           'Safe and comfortable hostel near University', 'Mikocheni, Dar es Salaam', -6.7833, 39.2333,

           'Dar es Salaam', 'Mikocheni', '0712345678', 4.8, 340,

           '{"wifi": true, "security": true, "study_room": true, "parking": false}'::jsonb,

           'No smoking inside rooms. Quiet hours 10pm-6am.'

         WHERE NOT EXISTS (SELECT 1 FROM hostels WHERE slug = 'sunshine-hostel')`,

        [userId]

      );



      const hostel = await client.query(`SELECT id FROM hostels WHERE slug = 'sunshine-hostel'`);

      const hostelId = hostel.rows[0]?.id;



      if (hostelId) {

        const rooms = [

          { num: '101', type: 'single', name: 'Deluxe Single Room', price: 250000, cap: 1, occ: 1, bath: true },

          { num: '102', type: 'single', name: 'Standard Single Room', price: 200000, cap: 1, occ: 0, bath: false },

          { num: '201', type: 'shared_4', name: '4-Bed Shared Room', price: 80000, cap: 4, occ: 2, bath: false },

          { num: '202', type: 'shared_6', name: '6-Bed Dormitory', price: 70000, cap: 6, occ: 6, bath: false },

        ];



        for (const r of rooms) {

          const existing = await client.query(

            'SELECT id FROM hostel_rooms WHERE hostel_id = $1 AND room_number = $2',

            [hostelId, r.num]

          );

          let roomId = existing.rows[0]?.id;

          if (!roomId) {

            const ins = await client.query(

              `INSERT INTO hostel_rooms (hostel_id, room_number, room_type, name, price_per_month, deposit_amount, capacity, current_occupancy, has_private_bathroom, amenities)

               VALUES ($1, $2, $3, $4, $5, $5, $6, $7, $8, $9) RETURNING id`,

              [hostelId, r.num, r.type, r.name, r.price, r.cap, r.occ, r.bath, JSON.stringify({ bed: true, desk: true })]

            );

            roomId = ins.rows[0].id;

          }

          await seedAvailability(client, roomId, r.cap, r.occ);

        }

      }



      await client.query(

        `INSERT INTO jobs (employer_id, title, slug, description, job_type, salary_min, salary_max, location, application_deadline)

         SELECT $1, 'Flutter Developer', 'flutter-developer-demo', 'Build mobile apps for LINKA marketplace', 'full_time', 1500000, 2500000, 'Dar es Salaam', CURRENT_DATE + INTERVAL '30 days'

         WHERE NOT EXISTS (SELECT 1 FROM jobs WHERE slug = 'flutter-developer-demo')`,

        [userId]

      );



      await client.query(

        `INSERT INTO wallets (user_id, balance) VALUES ($1, 250000)

         ON CONFLICT (user_id) DO UPDATE SET balance = 250000`,

        [userId]

      );

      const loc = await client.query(
        `SELECT
          r.id AS region_id,
          d.id AS district_id,
          w.id AS ward_id,
          s.id AS street_id
         FROM regions r
         JOIN districts d ON d.region_id = r.id AND d.name ILIKE '%Kinondoni%'
         JOIN wards w ON w.district_id = d.id AND w.name ILIKE '%Mikocheni%'
         LEFT JOIN streets s ON s.ward_id = w.id
         WHERE r.code = '02'
         ORDER BY s.name NULLS LAST
         LIMIT 1`
      );

      if (loc.rows[0]) {
        const { region_id, district_id, ward_id, street_id } = loc.rows[0];
        await client.query(
          `UPDATE properties SET
            region_id = $1, district_id = $2, ward_id = $3, street_id = $4,
            house_number = 'Apt 4B', nearest_landmark = 'Karibu na shule ya Mikocheni'
           WHERE slug = 'modern-2br-kinondoni'`,
          [region_id, district_id, ward_id, street_id]
        );
        await client.query(
          `UPDATE hostels SET
            region_id = $1, district_id = $2, ward_id = $3, street_id = $4,
            house_number = 'H12', nearest_landmark = 'Karibu na Mikocheni Plaza'
           WHERE slug = 'sunshine-hostel'`,
          [region_id, district_id, ward_id, street_id]
        );
      }

    }



    console.log(`Seed complete. Demo login: ${DEMO_PHONE} / ${DEMO_PASSWORD}`);

  } finally {

    client.release();

    await pool.end();

  }

}



seed().catch((err) => {

  console.error(err);

  process.exit(1);

});

