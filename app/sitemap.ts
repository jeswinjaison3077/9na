import { q } from "@/lib/db";
import { LIVE } from "@/lib/store";
export const dynamic = "force-dynamic";
export default async function sitemap() {
  const base = process.env.SITE_URL ?? "http://localhost:3000";
  const rows = await q(`select p.slug,p.updated_at from products p where ${LIVE}`);
  return [{ url: base }, { url: base + "/shop" }, ...rows.map((p) => ({ url: `${base}/p/${p.slug}`, lastModified: p.updated_at }))];
}
