// One-time setup: creates the database and tables, and generates the secrets in .env.local.
//   npm run setup
// The private signing key stays in .env.local. Give each brand backend the PUBLIC key printed at the end.
import { generateKeyPairSync, randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const ENV_FILE = ".env.local";
const env = existsSync(ENV_FILE) ? readFileSync(ENV_FILE, "utf8") : "";
const has = (key) => new RegExp(`^${key}=`, "m").test(env);

const additions = [];
let publicKeyB64 = null;

if (!has("CENTER_DATABASE_URL")) additions.push("CENTER_DATABASE_URL=mysql://root@127.0.0.1:3306/center_cms");
if (!has("SESSION_SECRET")) additions.push(`SESSION_SECRET=${randomBytes(48).toString("base64url")}`);
if (!has("CENTER_PRIVATE_KEY_B64")) {
  const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  additions.push(`CENTER_PRIVATE_KEY_B64=${Buffer.from(privateKey.export({ type: "pkcs8", format: "pem" })).toString("base64")}`);
  publicKeyB64 = Buffer.from(publicKey.export({ type: "spki", format: "pem" })).toString("base64");
}
if (additions.length > 0) writeFileSync(ENV_FILE, `${env}${env && !env.endsWith("\n") ? "\n" : ""}${additions.join("\n")}\n`);

process.loadEnvFile(ENV_FILE);
await import("./init-db.mjs");

if (publicKeyB64) {
  console.log("\nNew signing key generated. Set this on every brand backend:");
  console.log(`CENTER_CMS_PUBLIC_KEY_B64=${publicKeyB64}`);
} else {
  console.log("Signing key already exists in .env.local (kept).");
}
