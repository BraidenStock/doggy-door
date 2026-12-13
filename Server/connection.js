import 'dotenv/config';
import mysql from 'mysql2/promise';

// Not exported: the pool stays internal to this module
const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 3,
    maxIdle: 3,
    idleTimeout: 60000,
    queueLimit: 0
});

async function query(sql, params = []) {
    const [results] = await pool.execute(sql, params);
    return results;
}

export { query };