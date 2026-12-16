/**
 * Every brand CMS the portal can open. `cmsUrl` is where that brand's admin panel lives
 * (savana.com/cms, sadali.com/cms, ...); a brand without a URL is shown as "coming soon".
 */
export type Brand = {
  slug: string;
  name: string;
  description: string;
  cmsUrl: string | null;
};

export const BRANDS: Brand[] = [
  {
    slug: "savana",
    name: "Savana Spa & Salon",
    description: "Spa and salon in Nusa Lembongan",
    cmsUrl: process.env.SAVANA_CMS_URL ?? "http://localhost:3000/cms",
  },
  {
    slug: "sadali",
    name: "Sadali",
    description: "Spa and salon in Nusa Dua",
    cmsUrl: process.env.SADALI_CMS_URL ?? (process.env.NODE_ENV === "production" ? null : "http://localhost:3001/cms"),
  },
];

export const findBrand = (slug: string) => BRANDS.find((b) => b.slug === slug);
