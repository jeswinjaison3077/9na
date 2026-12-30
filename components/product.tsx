import Link from "next/link";
import { Card, off, rupees } from "@/lib/store";
import { Art } from "./art";
import { Spotlight } from "./fx";

export function Photo({ id, name, className = "" }: { id: number | null; name: string; className?: string }) {
  return id ? <img src={"/img/" + id} alt={name} loading="lazy" className={"aspect-square w-full bg-tile object-cover " + className} />
    : <Art name={name} className={"aspect-square " + className} />;
}

export function ProductCard({ p, i = 0, list = false }: { p: Card; i?: number; list?: boolean }) {
  const discount = off(p.price, p.mrp);
  return (
    <Link href={"/p/" + p.slug} className={"rise group rounded-xl border border-line bg-white p-2 transition duration-300 hover:-translate-y-1 hover:border-ink " + (list ? "col-span-full grid grid-cols-[110px_1fr] gap-4 sm:grid-cols-[180px_1fr]" : "flex flex-col")} style={{ animationDelay: `${Math.min(i, 8) * 60}ms` }}>
      <Spotlight className="overflow-hidden rounded-lg">
        <Photo id={p.image_id} name={p.name} className={p.image_id ? "transition duration-500 group-hover:scale-[1.06]" : ""} />
        {p.stock < 1 ? <span className="absolute left-2 top-2 rounded-md bg-ink px-2 py-0.5 text-xs font-semibold text-white">Sold out</span>
          : discount > 0 && <span className="absolute left-2 top-2 rounded-md bg-accent px-2 py-0.5 text-xs font-semibold text-white">{discount}% off</span>}
      </Spotlight>
      <div className="flex flex-1 flex-col px-1 pb-1 pt-2">
        <p className="text-xs text-mute">{p.brand}</p>
        <h3 className="line-clamp-2 font-sans text-sm font-medium group-hover:text-accent">{p.name}</h3>
        <p className="mt-auto pt-2"><b className="font-display text-lg">{rupees(p.price)}</b>{discount > 0 && <s className="ml-2 text-sm text-mute">{rupees(p.mrp)}</s>}</p>
        <p className="text-xs text-mute">{p.stock > 0 && p.stock <= 5 ? <span className="text-accent">Only {p.stock} left</span> : p.reviews ? `★ ${p.rating.toFixed(1)} (${p.reviews})` : "\u00a0"}</p>
      </div>
    </Link>
  );
}

export function Shelf({ title, items, href }: { title: string; items: Card[]; href?: string }) {
  if (!items.length) return null;
  return (
    <section className="mt-12">
      <div className="mb-4 flex items-baseline justify-between">
        <h2 className="!text-2xl">{title}</h2>{href && <Link href={href} className="link text-sm">View all</Link>}
      </div>
      <div className="grid-products">{items.map((p, i) => <ProductCard key={p.id} p={p} i={i} />)}</div>
    </section>
  );
}
