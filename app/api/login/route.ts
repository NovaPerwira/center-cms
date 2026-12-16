import { NextResponse } from "next/server";
import { authenticate } from "@/lib/auth";
import { blockedFor, clearFailures, clientIp, limitKey, recordFailure } from "@/lib/login-limit";
import { createSessionCookie } from "@/lib/session";

export async function POST(req: Request) {
  const { email, password } = (await req.json().catch(() => ({}))) as { email?: string; password?: string };
  if (!email || !password) return NextResponse.json({ error: "Email and password are required" }, { status: 400 });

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

  const res = NextResponse.json({ ok: true });
  res.cookies.set(await createSessionCookie({ userId: user.id, email: user.email, name: user.name }));
  return res;
}
