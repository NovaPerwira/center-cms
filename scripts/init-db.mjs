// Creates the database and tables if they are missing. Safe to run on every start (IF NOT EXISTS).
// Reads CENTER_DATABASE_URL from the environment; it never touches keys or secrets.
import mysql from "mysql2/promise";

const url = new URL(process.env.CENTER_DATABASE_URL ?? "");
const database = url.pathname.slice(1);

const connection = await mysql.createConnection({
  host: url.hostname,
  port: Number(url.port || 3306),
  user: decodeURIComponent(url.username),
  password: decodeURIComponent(url.password),
});
await connection.query(`CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
await connection.query(`USE \`${database}\``);
await connection.query(`
  CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(100) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL DEFAULT '',
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`);
await connection.query(`
  CREATE TABLE IF NOT EXISTS brand_access (
    user_id INT NOT NULL,
    brand_slug VARCHAR(50) NOT NULL,
    PRIMARY KEY (user_id, brand_slug),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  )`);
await connection.end();

console.log(`Database "${database}" is ready.`);
