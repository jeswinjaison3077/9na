export default function robots() {
  return { rules: { userAgent: "*", disallow: ["/admin", "/account", "/checkout", "/cart", "/orders"] }, sitemap: (process.env.SITE_URL ?? "http://localhost:3000") + "/sitemap.xml" };
}
