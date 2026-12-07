"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const promise_1 = __importDefault(require("mysql2/promise"));
const dbHost = process.env.DB_HOST || process.env.MYSQLHOST || 'localhost';
const dbPort = Number(process.env.DB_PORT || process.env.MYSQLPORT) || 3306;
const dbUser = process.env.DB_USER || process.env.MYSQLUSER || 'alfatich';
const envDbPassword = process.env.DB_PASSWORD ?? process.env.MYSQLPASSWORD;
if (process.env.NODE_ENV === 'production' && envDbPassword === undefined) {
    throw new Error('DB_PASSWORD wajib diset di environment production');
}
const dbPassword = envDbPassword ?? 'alfatich123';
const dbName = process.env.DB_NAME || process.env.MYSQLDATABASE || 'alfatich_db';
const pool = promise_1.default.createPool({
    host: dbHost,
    port: dbPort,
    user: dbUser,
    password: dbPassword,
    database: dbName,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0,
});
// Test connection on startup
pool.getConnection()
    .then(conn => {
    console.log('✅ MySQL connected to', dbName);
    conn.release();
})
    .catch(err => {
    console.error('❌ MySQL connection failed:', err.message);
    console.error('   Make sure MySQL is running and credentials are correct in .env');
});
exports.default = pool;
//# sourceMappingURL=connection.js.map