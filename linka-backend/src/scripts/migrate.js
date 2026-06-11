require('dotenv').config();

const fs = require('fs');

const path = require('path');

const { pool } = require('../config/database');



const scripts = ['schema.sql', 'housing_schema.sql', 'payments_schema.sql', 'locations_schema.sql'];



async function migrate() {

  const client = await pool.connect();

  try {

    for (const file of scripts) {

      const schemaPath = path.join(__dirname, file);

      if (!fs.existsSync(schemaPath)) continue;

      const sql = fs.readFileSync(schemaPath, 'utf8');

      await client.query(sql);

      console.log(`Applied: ${file}`);

    }

    console.log('Database migration completed successfully');

  } catch (err) {

    console.error('Migration failed:', err.message);

    process.exit(1);

  } finally {

    client.release();

    await pool.end();

  }

}



migrate();

