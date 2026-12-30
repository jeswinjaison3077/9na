import Link from "next/link";
import { cookies } from "next/headers";
import { q } from "@/lib/db";
import { cards, SORTS } from "@/lib/store";
import { Shelf, Photo } from "@/components/product";
import { Reveal } from "@/components/ui";
import { Art } from "@/components/art";
import { BlurWords, Carousel, Magnet, Marquee, Spotlight } from "@/components/fx";

export default async function Home() {
  const banners = await q("select * from banners where active order by position,id");
  const [s] = await q("select value from settings where key='sections'");
  const recent = ((await cookies()).get("seen")?.value ?? "").split(".").map(Number).filter(Boolean).slice(0, 4);
  const cats = await q("select name,slug,image_id from categories where parent_id is null order by position,name");
  const show = await cards("v.stock>0", [], "p.featured desc, p.bestseller desc, p.id", 3);
  const strip = await q("select name,slug from categories order by parent_id nulls first, position, name");
  const blocks: Record<string, () => Promise<React.ReactNode>> = {
    featured: async () => <Shelf title="Featured" items={await cards("p.featured", [], undefined, 4)} />,
    bestsellers: async () => <Shelf title="Best sellers" items={await cards("p.bestseller", [], SORTS.popular[1].replace("v.", "v."), 4)} href="/shop?sort=popular" />,
    new: async () => <Shelf title="New arrivals" items={await cards("true", [], undefined, 8)} href="/shop" />,
    deals: async () => <Shelf title="Best discounts" items={await cards("v.mrp>v.price", [], SORTS.discount[1], 4)} href="/shop?sale=1&sort=discount" />,
    categories: async () => (
      <section className="mt-12"><h2 className="mb-4 !text-2xl">Shop by category</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{cats.map((c) => (
          <Link key={c.slug} href={"/shop?c=" + c.slug} className="group overflow-hidden rounded-xl border border-line bg-white transition duration-300 hover:-translate-y-1 hover:border-ink">
            <Spotlight><Photo id={c.image_id} name={c.name} className="!aspect-[4/3]" /></Spotlight>
            <p className="flex justify-between px-3 py-3 font-display font-semibold">{c.name}<span className="transition group-hover:translate-x-1">›</span></p>
          </Link>
        ))}</div>
      </section>
    ),
  };
  return (
    <>
      <Carousel slides={banners.map((b, k) => (
        <div key={b.id} className={"relative grid h-full min-h-[26rem] items-center overflow-hidden text-white sm:grid-cols-[1.1fr_1fr] " + ["bg-moss", "bg-ink", "bg-accent"][k % 3]}>
          {b.image_id && <><img src={"/img/" + b.image_id} alt="" className="absolute inset-0 size-full object-cover" /><div className="absolute inset-0 bg-ink/55" /></>}
          <div className="relative p-6 sm:p-12">
            <h1 className="!text-4xl !leading-[1.05] sm:!text-6xl"><BlurWords text={b.title} /></h1>
            <p className="mt-4 max-w-md text-white/85">{b.subtitle}</p>
            <div className="mt-7"><Magnet><Link href={b.link} className="btn-light">Shop now</Link></Magnet></div>
          </div>
          {!b.image_id && <div className="relative hidden h-full min-h-[26rem] sm:block">{show.map((p, i) => (
            <Link key={p.id} href={"/p/" + p.slug} aria-label={p.name} className={"float group absolute block overflow-hidden rounded-2xl border-4 border-white " + ["left-[4%] top-[14%] w-[46%] -rotate-6", "right-[7%] top-[8%] w-[38%] rotate-6", "bottom-[9%] right-[20%] w-[40%] -rotate-2"][i]} style={{ animationDelay: `${i * -1.6}s` }}>
              <Photo id={p.image_id} name={p.name} />
            </Link>
          ))}</div>}
        </div>
      ))} />
      <div className="mt-4"><Marquee>{[...strip, ...strip.length < 8 ? strip : []].map((c, i) => <Link key={i} href={"/shop?c=" + c.slug} className="whitespace-nowrap rounded-full border border-line bg-white px-5 py-2 text-sm font-medium hover:border-ink hover:bg-sun">{c.name}</Link>)}</Marquee></div>
      <ul className="mt-6 grid gap-3 sm:grid-cols-3">{[["Free delivery", "On orders above ₹999"], ["Cash on Delivery", "Pay when it arrives"], ["Returns", "Request from your order page on eligible items"]].map(([a, b]) => <li key={a} className="rounded-xl border border-line bg-white px-4 py-3"><p className="font-display font-semibold">{a}</p><p className="text-sm text-mute">{b}</p></li>)}</ul>
      {await Promise.all((s?.value ?? "").split(",").filter((k: string) => blocks[k]).map(async (k: string) => <Reveal key={k}>{await blocks[k]()}</Reveal>))}
      {recent.length > 0 && <Shelf title="Recently viewed" items={await cards("p.id=any($1::int[])", [recent])} />}
    </>
  );
}
