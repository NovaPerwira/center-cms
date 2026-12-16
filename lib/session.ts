import { createPublicKey } from "node:crypto";
import { SignJWT, importPKCS8, importSPKI, jwtVerify } from "jose";
import { cookies } from "next/headers";

export const SESSION_COOKIE = "center_session";
const SESSION_HOURS = 12;
const BRAND_TOKEN_HOURS = 8;

export type Session = { userId: number; email: string; name: string };

const sessionKey = () => new TextEncoder().encode(process.env.SESSION_SECRET ?? "");

/** Portal login session: an HS256 JWT in an httpOnly cookie. */
export async function createSessionCookie(session: Session) {
  const token = await new SignJWT({ email: session.email, name: session.name })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(session.userId))
    .setIssuedAt()
    .setExpirationTime(`${SESSION_HOURS}h`)
    .sign(sessionKey());

  return {
    name: SESSION_COOKIE,
    value: token,
    httpOnly: true,
    sameSite: "lax" as const,
    // Secure cookies need HTTPS; COOKIE_SECURE=false lets a plain-HTTP local test keep its session.
    secure: process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE === "true" : process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_HOURS * 3600,
  };
}

export async function getSession(): Promise<Session | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, sessionKey(), { algorithms: ["HS256"] });
    return { userId: Number(payload.sub), email: String(payload.email), name: String(payload.name ?? "") };
  } catch {
    return null;
  }
}

/**
 * Checks a brand token presented by a brand backend (server to server). The public key is derived
 * from our own private key, so a token only passes if center-cms itself signed it for that brand.
 */
export async function verifyBrandToken(token: string, brand: string): Promise<{ userId: number; email: string } | null> {
  try {
    const privatePem = Buffer.from(process.env.CENTER_PRIVATE_KEY_B64 ?? "", "base64").toString("utf8");
    const publicPem = createPublicKey(privatePem).export({ type: "spki", format: "pem" }).toString();
    const key = await importSPKI(publicPem, "RS256");
    const { payload } = await jwtVerify(token, key, { algorithms: ["RS256"], issuer: "center-cms", audience: brand });
    const brands = Array.isArray(payload.brands) ? payload.brands.map(String) : [];
    if (!brands.includes(brand)) return null;
    return { userId: Number(payload.sub), email: String(payload.email) };
  } catch {
    return null;
  }
}

/**
 * Token a brand CMS and API accept: RS256, issuer `center-cms`, audience = the brand slug.
 * The brand verifies it with the public key only, so it can never mint tokens itself.
 */
export async function signBrandToken(session: Session, brand: string, allowedBrands: string[]) {
  const pem = Buffer.from(process.env.CENTER_PRIVATE_KEY_B64 ?? "", "base64").toString("utf8");
  const key = await importPKCS8(pem, "RS256");
  return new SignJWT({ email: session.email, name: session.name, brands: allowedBrands })
    .setProtectedHeader({ alg: "RS256" })
    .setSubject(String(session.userId))
    .setIssuer("center-cms")
    .setAudience(brand)
    .setIssuedAt()
    .setExpirationTime(`${BRAND_TOKEN_HOURS}h`)
    .sign(key);
}
