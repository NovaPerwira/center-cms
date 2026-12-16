import { NextResponse } from "next/server";
import { bearerToken } from "@/lib/auth";
import { db } from "@/lib/db";
import { verifyBrandToken } from "@/lib/session";

/** Renames a user of this brand (display name only; email, password and access stay in center-cms). */
export async function PATCH(req: Request, { params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params;
  const token = bearerToken(req);
  if (!token || !(await verifyBrandToken(token, slug))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { name } = (await req.json().catch(() => ({}))) as { name?: string };
  if (typeof name !== "string" || name.trim() === "" || name.length > 100) {
    return NextResponse.json({ error: "name must be 1-100 characters" }, { status: 400 });
  }

  const [result] = await db().query(
    "UPDATE users u JOIN brand_access b ON b.user_id = u.id SET u.name = ? WHERE u.id = ? AND b.brand_slug = ?",
    [name.trim(), Number(id), slug],
  );
  if ((result as { affectedRows: number }).affectedRows === 0) return NextResponse.json({ error: "User not found" }, { status: 404 });

  const [rows] = await db().query("SELECT id, email, name, created_at FROM users WHERE id = ?", [Number(id)]);
  return NextResponse.json((rows as unknown[])[0]);
}
