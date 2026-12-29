import Link from "next/link";
import { q } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { rupees } from "@/lib/store";
import { productBulk } from "@/lib/admin";
import { BulkTable } from "@/components/bulk";

export default async function Products({ searchParams }: any) {
  await requireAdmin();
  const sp = await searchParams;
  const term = String(sp.q ?? ""), cat = Number(sp.category) || 0, status = String(sp.status ?? ""), stock = String(sp.stock ?? "");
  const orders: Record<string, string> = { updated: "p.updated_at desc", name: "p.name", price: "v.price", stock: "v.stock" };
  const rows = await q(`select p.id,p.name,p.status,p.publish_at,p.updated_at,c.name category,v.price,v.stock,v.sku,
    (select image_id from product_images i where i.product_id=p.id order by position limit 1) image_id
    from products p left join categories c on c.id=p.category_id
    left join lateral (select min(price) price,coalesce(sum(stock),0)::int stock,min(sku) sku from variants where product_id=p.id and active) v on true
    where ($1='' or strpos(lower(p.name),lower($1))>0 or exists(select 1 from variants x where x.product_id=p.id and strpos(lower(x.sku),lower($1))>0))
      and ($2=0 or p.category_id=$2) and (case when $3='' then p.status<>'archived' else p.status=$3 end)
      and ($4='' or ($4='out' and v.stock=0) or ($4='in' and v.stock>0))
    order by ${orders[String(sp.sort)] ?? orders.updated}`, [term, cat, status, stock]);
  const cats = await q("select id,name from categories order by name");
  return (
    <div className="space-y-4">
      <div className="flex justify-between"><h1>Products</h1><Link href="/admin/products/new" className="btn-accent">Add product</Link></div>
      <form className="grid gap-2 sm:grid-cols-6">
        <input name="q" defaultValue={term} placeholder="Name or SKU" aria-label="Search" />
        <select name="category" defaultValue={cat} aria-label="Category"><option value="0">All categories</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <select name="status" defaultValue={status} aria-label="Status"><option value="">All statuses</option><option value="published">Published</option><option value="draft">Draft</option><option value="archived">Deleted</option></select>
        <select name="stock" defaultValue={stock} aria-label="Availability"><option value="">Any stock</option><option value="in">In stock</option><option value="out">Out of stock</option></select>
        <select name="sort" defaultValue={sp.sort} aria-label="Sort"><option value="updated">Last updated</option><option value="name">Name</option><option value="price">Price</option><option value="stock">Stock</option></select>
        <button className="btn-line">Filter</button>
      </form>
      <BulkTable action={productBulk}>
        {rows.map((p) => <tr key={p.id}>
          <td><input type="checkbox" name="ids" value={p.id} aria-label={"Select " + p.name} /></td>
          <td>{p.image_id ? <img src={"/img/" + p.image_id} alt="" className="size-10 object-cover" /> : <span className="block size-10 bg-tile" />}</td>
          <td><Link className="link" href={"/admin/products/" + p.id}>{p.name}</Link><br /><span className="text-mute">{p.sku}</span></td>
          <td>{p.category}</td><td>{p.price ? rupees(p.price) : "—"}</td><td className={p.stock ? "" : "text-accent"}>{p.stock}</td>
          <td className="capitalize">{p.status === "published" && p.publish_at > new Date() ? "scheduled" : p.status === "archived" ? "deleted" : p.status}</td>
          <td>{new Date(p.updated_at).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}</td>
        </tr>)}
      </BulkTable>
    </div>
  );
}
