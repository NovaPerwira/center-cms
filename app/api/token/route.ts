import { NextResponse } from "next/server";
import { authenticate, brandsOf } from "@/lib/auth";
import { findBrand } from "@/lib/brands";
import { blockedFor, clearFailures, clientIp, limitKey, recordFailure } from "@/lib/login-limit";
import { signBrandToken } from "@/lib/session";

/**
 * Credentials for a brand token, used by a brand backend's own `POST /auth/login`
 * (so API clients such as Bruno can log in without the portal). Same token as the portal issues.
 */
export async function POST(req: Request) {
  const { email, password, brand } = (await req.json().catch(() => ({}))) as { email?: string; password?: string; brand?: string };
  if (!email || !password || !brand) return NextResponse.json({ error: "email, password and brand are required" }, { status: 400 });
  if (!findBrand(brand)) return NextResponse.json({ error: "Unknown brand" }, { status: 404 });

  const key = limitKey(email, clientIp(req));
  const wait = blockedFor(key);
  if (wait > 0) {
    return NextResponse.json(
      { error: `Too many failed attempts. Try again in ${wait} seconds` },
      { status: 429, headers: { "Retry-After": String(wait) } },
    );
  }

  const user = await authenticate(email, password);
  if (!user) {
    recordFailure(key);
    return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
  }
  clearFailures(key);

  const allowed = await brandsOf(user.id);
  if (!allowed.includes(brand)) return NextResponse.json({ error: "No access to this brand" }, { status: 403 });

  const access_token = await signBrandToken({ userId: user.id, email: user.email, name: user.name }, brand, allowed);
  return NextResponse.json({ access_token, user: { id: user.id, email: user.email, name: user.name } });
}
