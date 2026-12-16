import { redirect } from "next/navigation";
import { BRANDS } from "@/lib/brands";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";

/** The portal: after login the user picks which brand CMS to open. */
export default async function Portal() {
  const session = await getSession();
  if (!session) redirect("/login");

  const [rows] = await db().query("SELECT brand_slug FROM brand_access WHERE user_id = ?", [session.userId]);
  const allowed = new Set((rows as { brand_slug: string }[]).map((r) => r.brand_slug));

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col gap-8 p-8">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Center CMS</h1>
          <p className="text-sm text-stone-500">Signed in as {session.name || session.email}</p>
        </div>
        <form action="/api/logout" method="post">
          <button type="submit" className="text-sm text-red-600 hover:underline">
            Log out
          </button>
        </form>
      </header>

      <section>
        <h2 className="mb-3 text-sm tracking-wide text-stone-500 uppercase">Choose a CMS</h2>
        <ul className="grid gap-4 sm:grid-cols-2">
          {BRANDS.map((brand) => {
            const available = brand.cmsUrl !== null;
            const hasAccess = allowed.has(brand.slug);
            const card = "flex flex-col gap-1 rounded-2xl border p-5";
            if (available && hasAccess) {
              return (
                <li key={brand.slug}>
                  <a href={`/api/launch/${brand.slug}`} className={`${card} border-amber-300 bg-white hover:border-amber-500 hover:shadow-sm`}>
                    <span className="text-lg font-semibold">{brand.name}</span>
                    <span className="text-sm text-stone-600">{brand.description}</span>
                    <span className="mt-2 text-sm font-medium text-amber-700">Open CMS →</span>
                  </a>
                </li>
              );
            }
            return (
              <li key={brand.slug} className={`${card} border-stone-200 bg-stone-100 text-stone-500`}>
                <span className="text-lg font-semibold">{brand.name}</span>
                <span className="text-sm">{available ? "You do not have access to this CMS." : "Coming soon"}</span>
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}
