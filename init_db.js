const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

async function initializeDatabase({ force = false } = {}) {
  const connectionConfig = {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306'),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true // critical to allow running schema.sql file directly
  };

  console.log('Connecting to MySQL server...');
  let connection;
  try {
    connection = await mysql.createConnection(connectionConfig);
    console.log('Connected to MySQL server successfully.');

    if (!force) {
      const databaseName = process.env.DB_NAME || 'hostelfix';
      const [tables] = await connection.query(
        'SELECT COUNT(*) AS tableCount FROM information_schema.tables WHERE table_schema = ? AND table_name = ?',
        [databaseName, 'complaints']
      );
      if (tables[0].tableCount > 0) {
        console.log('Database already initialized; preserving existing data.');
        return;
      }
    }

    const schemaPath = path.join(__dirname, 'schema.sql');
    console.log(`Reading schema file from ${schemaPath}...`);
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');

    console.log('Executing database schema creation and seeding...');
    await connection.query(schemaSql);
    console.log('Database initialized and seeded successfully!');
  } catch (error) {
    console.error('Database initialization failed.');
    if (error && error.code === 'ECONNREFUSED') {
      console.error('MySQL is not running or is not reachable at the configured host/port.');
      console.error('Start MySQL/MariaDB and make sure DB_HOST, DB_PORT, DB_USER, and DB_PASSWORD are correct.');
      console.error('Example config can be added in a .env file using the settings in .env.example.');
    } else {
      console.error('Error details:', error);
    }
    throw error;
  } finally {
    if (connection) {
      await connection.end();
      console.log('Database connection closed.');
    }
  }
}

if (require.main === module) {
  initializeDatabase();
}

module.exports = initializeDatabase;
