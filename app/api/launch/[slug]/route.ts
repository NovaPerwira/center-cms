import { NextResponse } from "next/server";
import { findBrand } from "@/lib/brands";
import { brandsOf } from "@/lib/auth";
import { getSession, signBrandToken } from "@/lib/session";

/**
 * Opens a brand CMS: checks the user may use it, mints a short-lived token for that brand and
 * sends the browser to `<cmsUrl>/auth/callback#token=...` (the fragment never reaches a server log).
 */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const brand = findBrand(slug);
  if (!brand || !brand.cmsUrl) return NextResponse.json({ error: "Unknown or unavailable CMS" }, { status: 404 });

  const session = await getSession();
  if (!session) return NextResponse.redirect(new URL(`/login?brand=${encodeURIComponent(slug)}`, req.url));

  const allowed = await brandsOf(session.userId);
  if (!allowed.includes(slug)) return NextResponse.json({ error: "You do not have access to this CMS" }, { status: 403 });

  const token = await signBrandToken(session, slug, allowed);
  return NextResponse.redirect(`${brand.cmsUrl.replace(/\/$/, "")}/auth/callback#token=${token}`);
}
