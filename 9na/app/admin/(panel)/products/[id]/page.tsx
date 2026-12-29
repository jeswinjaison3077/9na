import { notFound } from "next/navigation";
import { q } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { duplicateProduct } from "@/lib/admin";
import { ProductForm } from "@/components/product-form";

export default async function Edit({ params, searchParams }: any) {
  await requireAdmin();
  const { id } = await params;
  const saved = String((await searchParams).saved ?? "");
  const [p] = id === "new" ? [null] : await q("select * from products where id=$1", [Number(id) || 0]);
  if (id !== "new" && !p) notFound();
  const variants = p ? await q("select id,sku,size,color,price,mrp,stock from variants where product_id=$1 and active order by id", [p.id]) : [];
  const images = p ? (await q("select image_id from product_images where product_id=$1 order by position", [p.id])).map((r) => r.image_id) : [];
  const cats = await q("select c.id,coalesce(p.name||' › ','')||c.name label from categories c left join categories p on p.id=c.parent_id order by label");
  return (
    <div className="max-w-4xl space-y-4">
      <h1>{p ? p.name : "Add product"}</h1>
      {saved && <p className="bg-moss p-3 text-sm text-white">{saved === "published" ? <>Published. <a className="underline" href={"/p/" + p.slug} target="_blank">See it in the store</a></> : "Saved as draft."}</p>}
      {p && <div className="flex gap-4 text-sm"><a className="link" href={`/p/${p.slug}?preview=1`} target="_blank">Preview</a><form action={duplicateProduct}><input type="hidden" name="id" value={p.id} /><button className="link">Duplicate</button></form></div>}
      <ProductForm key={p ? String(+p.updated_at) : "new"} p={p && { ...p, publish_at: p.publish_at ? new Date(+p.publish_at + 19800_000).toISOString().slice(0, 16) : "" }} variants={variants.map((v) => ({ ...v, price: v.price / 100, mrp: v.mrp / 100 }))} images={images} cats={cats} />
    </div>
  );
}
