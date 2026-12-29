import Link from "next/link";
import { Card, off, rupees } from "@/lib/store";

export function Photo({ id, name, className = "" }: { id: number | null; name: string; className?: string }) {
  return id ? <img src={"/img/" + id} alt={name} loading="lazy" className={"aspect-square w-full bg-tile object-cover " + className} />
    : <div role="img" aria-label={name} className={"flex aspect-square w-full items-center justify-center bg-tile p-3 text-center font-display text-sm text-mute " + className}>{name}</div>;
}

export function ProductCard({ p, i = 0, list = false }: { p: Card; i?: number; list?: boolean }) {
  return (
    <Link href={"/p/" + p.slug} className={"rise group " + (list ? "col-span-full grid grid-cols-[110px_1fr] gap-4 sm:grid-cols-[180px_1fr]" : "block")} style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
      <div className="overflow-hidden"><Photo id={p.image_id} name={p.name} className="transition duration-500 group-hover:scale-[1.04]" /></div>
      <div className="pt-2">
        <p className="text-xs uppercase tracking-wide text-mute">{p.brand}</p>
        <h3 className="line-clamp-2 font-sans text-sm font-medium group-hover:text-accent">{p.name}</h3>
        <p className="mt-1 text-sm"><b>{rupees(p.price)}</b>{off(p.price, p.mrp) > 0 && <> <s className="text-mute">{rupees(p.mrp)}</s> <span className="text-moss">{off(p.price, p.mrp)}% off</span></>}</p>
        <p className="text-xs text-mute">{p.stock < 1 ? <span className="text-accent">Out of stock</span> : p.reviews ? `★ ${p.rating.toFixed(1)} (${p.reviews})` : "\u00a0"}</p>
      </div>
    </Link>
  );
}

export function Shelf({ title, items, href }: { title: string; items: Card[]; href?: string }) {
  if (!items.length) return null;
  return (
    <section className="mt-12">
      <div className="mb-4 flex items-baseline justify-between border-b border-ink pb-2">
        <h2>{title}</h2>{href && <Link href={href} className="link text-sm">View all</Link>}
      </div>
      <div className="grid-products">{items.map((p, i) => <ProductCard key={p.id} p={p} i={i} />)}</div>
    </section>
  );
}
