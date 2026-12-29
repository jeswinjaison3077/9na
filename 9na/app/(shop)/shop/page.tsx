import Link from "next/link";
import { q } from "@/lib/db";
import { cards, searchIds, SORTS } from "@/lib/store";
import { ProductCard, Shelf } from "@/components/product";

export const metadata = { title: "Shop" };
const PER_PAGE = 12;

export default async function Shop({ searchParams }: { searchParams: Promise<Record<string, string | string[]>> }) {
  const sp = await searchParams;
  const one = (k: string) => String([sp[k]].flat()[0] ?? "");
  const term = one("q").slice(0, 80), slug = one("c"), sort = SORTS[one("sort")] ? one("sort") : term ? "relevance" : "new";
  const brands = [sp.brand].flat().filter(Boolean) as string[];
  const cats = await q("select id,name,slug,parent_id,description from categories order by position,name");
  const cat = cats.find((c) => c.slug === slug);
  const where = ["true"], params: any[] = [];
  const add = (sql: string, v: any) => { params.push(v); where.push(sql.replace("?", "$" + params.length)); };
  let ranked: number[] = [];
  if (term) { ranked = await searchIds(term); add("p.id=any(?::int[])", ranked); }
  if (slug) add("p.category_id=any(?::int[])", cat ? [cat.id, ...cats.filter((c) => c.parent_id === cat.id).map((c) => c.id)] : []);
  const allBrands = (await cards(where.join(" and "), params, undefined, 2000)).map((p) => p.brand).filter(Boolean);
  if (brands.length) add("p.brand=any(?::text[])", brands);
  if (Number(one("min")) > 0) add("v.price>=?", Math.round(Number(one("min")) * 100));
  if (Number(one("max")) > 0) add("v.price<=?", Math.round(Number(one("max")) * 100));
  if (Number(one("rating")) > 0) add("r.rating>=?", Number(one("rating")));
  if (one("stock")) where.push("v.stock>0");
  if (one("sale")) where.push("v.mrp>v.price");
  const all = await cards(where.join(" and "), params, SORTS[sort]?.[1], 2000);
  if (sort === "relevance") all.sort((a, b) => ranked.indexOf(a.id) - ranked.indexOf(b.id));
  const pages = Math.max(1, Math.ceil(all.length / PER_PAGE));
  const page = Math.min(pages, Math.max(1, Math.floor(Number(one("page")) || 1)));
  const url = (change: Record<string, string>) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) for (const x of [v].flat()) u.append(k, x);
    for (const [k, v] of Object.entries(change)) u.set(k, v);
    return "/shop?" + u;
  };
  const list = one("view") === "list";
  const parent = cat && cats.find((c) => c.id === cat.parent_id);
  const subs = cat ? cats.filter((c) => c.parent_id === (cat.parent_id ?? cat.id)) : [];
  return (
    <>
      <nav aria-label="Breadcrumb" className="text-sm text-mute"><Link href="/">Home</Link> / <Link href="/shop">Shop</Link>{parent && <> / <Link href={"/shop?c=" + parent.slug}>{parent.name}</Link></>}{cat && <> / {cat.name}</>}</nav>
      <h1 className="mt-2">{term ? `Results for “${term}”` : cat?.name ?? "All products"}</h1>
      <p className="text-sm text-mute">{cat?.description} {all.length} product{all.length === 1 ? "" : "s"}</p>
      {subs.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{subs.map((c) => <Link key={c.id} href={"/shop?c=" + c.slug} className={"border px-3 py-1 text-sm " + (c.slug === slug ? "border-ink bg-ink text-white" : "border-line")}>{c.name}</Link>)}</div>}
      <div className="mt-5 grid gap-6 md:grid-cols-[220px_1fr]">
        <details className="group h-fit">
          <summary className="btn-line w-full md:hidden">Filter and sort</summary>
          <form key={JSON.stringify(sp)} action="/shop" className="mt-3 space-y-4 md:mt-0">
            {term && <input type="hidden" name="q" value={term} />}{slug && <input type="hidden" name="c" value={slug} />}{list && <input type="hidden" name="view" value="list" />}
            <label className="block"><span>Sort by</span><select name="sort" defaultValue={sort}>{term && <option value="relevance">Relevance</option>}{Object.entries(SORTS).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}</select></label>
            {allBrands.length > 0 && <fieldset><legend className="text-sm text-mute">Brand</legend>{[...new Set(allBrands)].sort().map((b) => <label key={b} className="flex gap-2 py-1 text-sm"><input type="checkbox" name="brand" value={b} defaultChecked={brands.includes(b)} />{b}</label>)}</fieldset>}
            <fieldset><legend className="text-sm text-mute">Price (₹)</legend><div className="flex gap-2"><input name="min" type="number" min="0" placeholder="Min" defaultValue={one("min")} aria-label="Minimum price" /><input name="max" type="number" min="0" placeholder="Max" defaultValue={one("max")} aria-label="Maximum price" /></div></fieldset>
            <label className="block"><span>Rating</span><select name="rating" defaultValue={one("rating")}><option value="">Any</option><option value="4">4★ and up</option><option value="3">3★ and up</option></select></label>
            <label className="flex gap-2 text-sm"><input type="checkbox" name="stock" value="1" defaultChecked={!!one("stock")} />In stock only</label>
            <label className="flex gap-2 text-sm"><input type="checkbox" name="sale" value="1" defaultChecked={!!one("sale")} />On offer</label>
            <div className="flex gap-2"><button className="btn flex-1">Apply</button><Link href={slug ? "/shop?c=" + slug : "/shop"} className="btn-line">Clear</Link></div>
          </form>
        </details>
        <div>
          <div className="mb-3 flex justify-end gap-3 text-sm"><Link href={url({ view: "grid" })} className={list ? "text-mute" : "underline"}>Grid</Link><Link href={url({ view: "list" })} className={list ? "underline" : "text-mute"}>List</Link></div>
          {all.length ? <div className="grid-products lg:!grid-cols-3">{all.slice((page - 1) * PER_PAGE, page * PER_PAGE).map((p, i) => <ProductCard key={p.id} p={p} i={i} list={list} />)}</div>
            : <><div className="panel"><h2>Nothing matches yet</h2><p className="text-sm text-mute">Try fewer filters or a broader word. <Link href="/shop" className="link">See everything</Link></p></div><Shelf title="You might like" items={await cards("p.bestseller", [], undefined, 3)} /></>}
          {pages > 1 && <nav aria-label="Pages" className="mt-8 flex justify-center gap-2">{Array.from({ length: pages }, (_, i) => <Link key={i} href={url({ page: String(i + 1) })} className={"border px-3 py-1.5 text-sm " + (page === i + 1 ? "border-ink bg-ink text-white" : "border-line")}>{i + 1}</Link>)}</nav>}
        </div>
      </div>
    </>
  );
}
