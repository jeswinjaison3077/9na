import Link from "next/link";
import { notFound } from "next/navigation";
import { q } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { cards, LIVE } from "@/lib/store";
import { addReview, toggleWishlist } from "@/lib/actions";
import { PinCheck, ProductBuy } from "@/components/buy";
import { Shelf } from "@/components/product";
import { ActionForm } from "@/components/ui";
import { Seen } from "@/components/seen";

async function load(slug: string, preview: boolean) {
  const [p] = await q(`select p.*,c.name category,c.slug category_slug from products p left join categories c on c.id=p.category_id where p.slug=$1 and ${preview ? "true" : LIVE}`, [slug]);
  return p;
}
export async function generateMetadata({ params }: any) {
  const p = await load((await params).slug, false);
  if (!p) return { title: "Product", robots: { index: false } };
  const title = p.seo_title || p.name, description = p.seo_description || p.description.slice(0, 155);
  return { title, description, openGraph: { title, description } };
}

export default async function Product({ params, searchParams }: any) {
  const user = await currentUser();
  const preview = user?.role === "admin" && !!(await searchParams).preview;
  const p = await load((await params).slug, preview);
  if (!p) notFound();
  const variants = await q("select id,sku,size,color,price,mrp,stock,image_id from variants where product_id=$1 and active order by id", [p.id]);
  if (!variants.length) notFound();
  const images = (await q("select image_id from product_images where product_id=$1 order by position", [p.id])).map((r) => r.image_id);
  const reviews = await q("select r.rating,r.body,r.created_at,u.name from reviews r join users u on u.id=r.user_id where r.product_id=$1 and not r.hidden order by r.created_at desc limit 50", [p.id]);
  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;
  const [wished] = user ? await q("select 1 from wishlist where user_id=$1 and product_id=$2", [user.id, p.id]) : [];
  const together = await cards("p.id in (select b.product_id from order_items a join order_items b on b.order_id=a.order_id and b.product_id<>a.product_id where a.product_id=$1)", [p.id], undefined, 4);
  const related = await cards("p.category_id=$1 and p.id<>$2", [p.category_id, p.id], undefined, 4);
  const lines = (t: string) => t.split("\n").map((x) => x.trim()).filter(Boolean);
  const ld = { "@context": "https://schema.org", "@type": "Product", name: p.name, brand: p.brand, sku: variants[0].sku, description: p.description,
    offers: { "@type": "Offer", priceCurrency: "INR", price: variants[0].price / 100, availability: "https://schema.org/" + (variants.some((v) => v.stock) ? "InStock" : "OutOfStock") },
    ...(reviews.length && { aggregateRating: { "@type": "AggregateRating", ratingValue: avg.toFixed(1), reviewCount: reviews.length } }) };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <Seen id={p.id} />
      {preview && <p className="mb-4 bg-ink p-2 text-center text-sm text-white">Admin preview · status: {p.status}</p>}
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-mute"><Link href="/">Home</Link> / <Link href={"/shop?c=" + p.category_slug}>{p.category}</Link> / {p.name}</nav>
      <ProductBuy name={p.name} images={images} variants={variants as any} header={<>
        <p className="text-sm uppercase tracking-wide text-mute">{p.brand}</p><h1>{p.name}</h1>
        <p className="text-sm">{reviews.length ? <a href="#reviews">★ {avg.toFixed(1)} · {reviews.length} review{reviews.length > 1 && "s"}</a> : "No reviews yet"}</p>
      </>}>
        <form action={toggleWishlist}><input type="hidden" name="product" value={p.id} /><button className="link text-sm">{wished ? "♥ In your wishlist (remove)" : "♡ Add to wishlist"}</button></form>
        <PinCheck />
        <ul className="mt-3 list-disc pl-5 text-sm">{lines(p.highlights).map((h) => <li key={h}>{h}</li>)}</ul>
        <dl className="mt-5 space-y-2 border-t border-line pt-4 text-sm">
          <div><dt className="font-semibold">Returns</dt><dd>{p.returnable ? "Returns can be requested from your order page after delivery." : "This item can't be returned."}</dd></div>
          <div><dt className="font-semibold">Warranty</dt><dd>{p.warranty || "No warranty stated."}</dd></div>
          <div><dt className="font-semibold">Seller</dt><dd>9NA</dd></div>
        </dl>
      </ProductBuy>
      <section className="mt-12 grid gap-8 md:grid-cols-2">
        <div><h2>Description</h2><p className="mt-2 whitespace-pre-line text-sm">{p.description}</p></div>
        <div><h2>Specifications</h2><table className="mt-2"><tbody>
          {lines(p.specs).map((l) => { const [k, ...v] = l.split(":"); return <tr key={l}><th className="font-normal text-mute">{k}</th><td>{v.join(":")}</td></tr>; })}
          {p.dimensions && <tr><th className="font-normal text-mute">Weight and dimensions</th><td>{p.dimensions}</td></tr>}
        </tbody></table></div>
      </section>
      <section id="reviews" className="mt-12 grid gap-8 md:grid-cols-2">
        <div><h2>Customer reviews</h2>
          {reviews.length > 0 && [5, 4, 3, 2, 1].map((s) => <div key={s} className="flex items-center gap-2 text-xs"><span className="w-6">{s}★</span><progress max={reviews.length} value={reviews.filter((r) => r.rating === s).length} className="h-2 w-40 accent-accent" /></div>)}
          {reviews.map((r, i) => <article key={i} className="border-b border-line py-3 text-sm"><p>{"★".repeat(r.rating)} <b>{r.name}</b> <span className="text-moss">Verified purchase</span></p><p>{r.body}</p></article>)}
        </div>
        <div><h2>Write a review</h2>
          <ActionForm action={addReview} className="mt-2 space-y-2">
            <input type="hidden" name="product" value={p.id} />
            <select name="rating" aria-label="Rating" defaultValue="5">{[5, 4, 3, 2, 1].map((s) => <option key={s} value={s}>{s} stars</option>)}</select>
            <textarea name="body" rows={3} aria-label="Review" placeholder="Available after delivery" />
            <button className="btn">Submit review</button>
          </ActionForm>
        </div>
      </section>
      <Shelf title="Frequently bought together" items={together} />
      <Shelf title="Similar products" items={related} />
    </>
  );
}
