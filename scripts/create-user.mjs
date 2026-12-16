// Usage: npm run create-user -- <email> <password> <name> <brand,brand,...>
//   e.g. npm run create-user -- admin@example.com "a-long-password" "Nova" savana,sadali
// Running it again for the same email resets the password and brand access.
import mysql from "mysql2/promise";
import { hashPassword } from "../lib/password.mjs";

// In Docker the settings are real environment variables and there is no .env.local.
try {
  process.loadEnvFile(".env.local");
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}

const [email, password, name = "", brands = ""] = process.argv.slice(2);
if (!email || !password || password.length < 8) {
  console.error("Usage: npm run create-user -- <email> <password (min 8 chars)> <name> <brand,brand,...>");
  process.exit(1);
}

const url = new URL(process.env.CENTER_DATABASE_URL);
const connection = await mysql.createConnection({
  host: url.hostname,
  port: Number(url.port || 3306),
  user: decodeURIComponent(url.username),
  password: decodeURIComponent(url.password),
  database: url.pathname.slice(1),
});

const hash = await hashPassword(password);
await connection.query(
  "INSERT INTO users (email, name, password_hash) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE name = VALUES(name), password_hash = VALUES(password_hash)",
  [email, name, hash],
);
const [[user]] = await connection.query("SELECT id FROM users WHERE email = ?", [email]);

await connection.query("DELETE FROM brand_access WHERE user_id = ?", [user.id]);
const slugs = brands.split(",").map((s) => s.trim()).filter(Boolean);
for (const slug of slugs) await connection.query("INSERT INTO brand_access (user_id, brand_slug) VALUES (?, ?)", [user.id, slug]);

await connection.end();
console.log(`User ready: ${email} (id ${user.id}), brands: ${slugs.join(", ") || "none"}`);
