import Link from "next/link";
import { cookies } from "next/headers";
import { q } from "@/lib/db";
import { cards, SORTS } from "@/lib/store";
import { Shelf, Photo } from "@/components/product";
import { Reveal } from "@/components/ui";

export default async function Home() {
  const banners = await q("select * from banners where active order by position,id");
  const [s] = await q("select value from settings where key='sections'");
  const recent = ((await cookies()).get("seen")?.value ?? "").split(".").map(Number).filter(Boolean).slice(0, 4);
  const cats = await q("select name,slug,image_id from categories where parent_id is null order by position,name");
  const blocks: Record<string, () => Promise<React.ReactNode>> = {
    featured: async () => <Shelf title="Featured" items={await cards("p.featured", [], undefined, 4)} />,
    bestsellers: async () => <Shelf title="Best sellers" items={await cards("p.bestseller", [], SORTS.popular[1].replace("v.", "v."), 4)} href="/shop?sort=popular" />,
    new: async () => <Shelf title="New arrivals" items={await cards("true", [], undefined, 8)} href="/shop" />,
    deals: async () => <Shelf title="Best discounts" items={await cards("v.mrp>v.price", [], SORTS.discount[1], 4)} href="/shop?sale=1&sort=discount" />,
    categories: async () => (
      <section className="mt-12"><h2 className="mb-4 border-b border-ink pb-2">Shop by category</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{cats.map((c) => <Link key={c.slug} href={"/shop?c=" + c.slug} className="group overflow-hidden"><Photo id={c.image_id} name={c.name} className="!aspect-[4/3] transition duration-500 group-hover:scale-[1.03]" /><p className="pt-2 text-sm font-medium">{c.name} →</p></Link>)}</div>
      </section>
    ),
  };
  return (
    <>
      <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto">
        {banners.map((b) => (
          <Link key={b.id} href={b.link} className="relative flex min-h-64 w-full shrink-0 snap-start items-end overflow-hidden bg-ink p-6 text-white sm:min-h-96 sm:p-10">
            {b.image_id && <img src={"/img/" + b.image_id} alt="" className="absolute inset-0 size-full object-cover opacity-60" />}
            <div className="rise relative max-w-lg"><h1 className="!text-4xl sm:!text-5xl">{b.title}</h1><p className="mt-2 text-white/80">{b.subtitle}</p><span className="btn-accent mt-5">Shop now</span></div>
          </Link>
        ))}
      </div>
      {await Promise.all((s?.value ?? "").split(",").filter((k: string) => blocks[k]).map(async (k: string) => <Reveal key={k}>{await blocks[k]()}</Reveal>))}
      {recent.length > 0 && <Shelf title="Recently viewed" items={await cards("p.id=any($1::int[])", [recent])} />}
    </>
  );
}
