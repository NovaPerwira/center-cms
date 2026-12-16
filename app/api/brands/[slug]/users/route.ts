import { NextResponse } from "next/server";
import { bearerToken } from "@/lib/auth";
import { db } from "@/lib/db";
import { verifyBrandToken } from "@/lib/session";

/** Users who may open this brand's CMS. Called by the brand backend with the caller's brand token. */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const token = bearerToken(req);
  if (!token || !(await verifyBrandToken(token, slug))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [rows] = await db().query(
    "SELECT u.id, u.email, u.name, u.created_at FROM users u JOIN brand_access b ON b.user_id = u.id WHERE b.brand_slug = ? ORDER BY u.id",
    [slug],
  );
  return NextResponse.json(rows);
}
