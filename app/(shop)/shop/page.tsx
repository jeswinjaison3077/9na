import Link from "next/link";
import { q } from "@/lib/db";
import { cards, searchIds, SORTS } from "@/lib/store";
import { ProductCard, Shelf } from "@/components/product";
import { Filters, Glide, Segmented } from "@/components/ios";
import { categoryIcon } from "@/components/icons";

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
  const [top] = await q("select coalesce(max(price),0)::int m from variants where active");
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
      <h1 className="mt-2 !text-4xl !font-bold">{term ? `Results for “${term}”` : cat?.name ?? "All products"}</h1>
      <p className="text-sm text-mute">{cat?.description} {all.length} product{all.length === 1 ? "" : "s"}</p>
      {subs.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{subs.map((c) => <Link key={c.id} href={"/shop?c=" + c.slug} className={"rounded-full px-4 py-1.5 text-sm font-medium transition active:scale-95 " + (c.slug === slug ? "bg-ink text-white" : "bg-white")}>{c.name}</Link>)}</div>}
      <div className="mt-5 grid gap-4 md:grid-cols-[240px_1fr] md:gap-6">
        <Filters brands={[...new Set(allBrands)].sort()} maxPrice={Math.max(100, Math.ceil(top.m / 100))} defaultSort={term ? "relevance" : "new"}
          sorts={[...(term ? [["relevance", "Relevance"] as [string, string]] : []), ...Object.entries(SORTS).map(([k, [l]]) => [k, l] as [string, string])]}
          categories={cats.filter((c) => !c.parent_id).flatMap((c) => [c, ...cats.filter((x) => x.parent_id === c.id)]).map((c) => ({ name: c.name, slug: c.slug, icon: categoryIcon(c.name), child: !!c.parent_id }))} />
        <div>
          <div className="mb-3 ml-auto w-44"><Segmented label="View" items={[{ key: "grid", label: "Grid", icon: "grid", on: !list, href: url({ view: "grid" }) }, { key: "list", label: "List", icon: "list", on: list, href: url({ view: "list" }) }]} /></div>
          {all.length ? <div className="grid-products lg:!grid-cols-3">{all.slice((page - 1) * PER_PAGE, page * PER_PAGE).map((p) => <Glide key={p.id} className={list ? "col-span-full" : ""}><ProductCard p={p} list={list} /></Glide>)}</div>
            : <><div className="panel"><h2>Nothing matches yet</h2><p className="text-sm text-mute">Try fewer filters or a broader word. <Link href="/shop" className="link">See everything</Link></p></div><Shelf title="You might like" items={await cards("p.bestseller", [], undefined, 3)} /></>}
          {pages > 1 && <nav aria-label="Pages" className="mt-8 flex justify-center gap-2">{Array.from({ length: pages }, (_, i) => <Link key={i} href={url({ page: String(i + 1) })} className={"grid size-9 place-items-center rounded-full text-sm " + (page === i + 1 ? "bg-ink text-white" : "bg-white")}>{i + 1}</Link>)}</nav>}
        </div>
      </div>
    </>
  );
}
