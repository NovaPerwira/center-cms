import { db } from "@/lib/db";
import { verifyPassword } from "@/lib/password.mjs";

export type CenterUser = { id: number; email: string; name: string };

/** Checks email + password. Same `null` for an unknown email and a wrong password, after a short pause. */
export async function authenticate(email: string, password: string): Promise<CenterUser | null> {
  const [rows] = await db().query("SELECT id, email, name, password_hash FROM users WHERE email = ?", [email]);
  const user = (rows as (CenterUser & { password_hash: string })[])[0];

  if (!user || !(await verifyPassword(password, user.password_hash))) {
    await new Promise((resolve) => setTimeout(resolve, 600));
    return null;
  }
  return { id: user.id, email: user.email, name: user.name };
}

/** Brand slugs the user may open. */
export async function brandsOf(userId: number): Promise<string[]> {
  const [rows] = await db().query("SELECT brand_slug FROM brand_access WHERE user_id = ?", [userId]);
  return (rows as { brand_slug: string }[]).map((r) => r.brand_slug);
}

/** `Authorization: Bearer <token>` from a server-to-server call. */
export function bearerToken(req: Request): string | null {
  const header = req.headers.get("authorization") ?? "";
  return header.startsWith("Bearer ") ? header.slice(7) : null;
}
