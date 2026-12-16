import mysql from "mysql2/promise";

const globalForDb = globalThis as unknown as { centerPool?: mysql.Pool };

/** One shared pool, reused across hot reloads in development. */
export function db(): mysql.Pool {
  if (!globalForDb.centerPool) {
    const url = new URL(process.env.CENTER_DATABASE_URL ?? "");
    globalForDb.centerPool = mysql.createPool({
      host: url.hostname,
      port: Number(url.port || 3306),
      user: decodeURIComponent(url.username),
      password: decodeURIComponent(url.password),
      database: url.pathname.slice(1),
      connectionLimit: 5,
    });
  }
  return globalForDb.centerPool;
}
