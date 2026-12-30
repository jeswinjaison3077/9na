"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { AnimatePresence, motion, MotionConfig, useDragControls } from "framer-motion";

const spring = { type: "spring", stiffness: 420, damping: 34 } as const;

/** Options with a marker that slides to the selected one. */
export function Segmented({ label, items }: { label: string; items: { key: string; label: string; on: boolean; onPick?: () => void; href?: string }[] }) {
  const id = useId();
  return (
    <MotionConfig reducedMotion="user">
      <div role="group" aria-label={label} className="inline-flex w-full rounded-xl border border-line bg-white p-0.5">
        {items.map((it) => {
          const inner = <>{it.on && <motion.span layoutId={id} transition={spring} className="absolute inset-0 rounded-[10px] bg-ink" />}<span className={"relative transition-colors " + (it.on ? "text-white" : "")}>{it.label}</span></>;
          const cls = "relative flex-1 whitespace-nowrap px-3 py-1.5 text-center text-sm";
          return it.href ? <Link key={it.key} href={it.href} scroll={false} aria-current={it.on || undefined} className={cls}>{inner}</Link>
            : <button key={it.key} type="button" onClick={it.onPick} aria-pressed={it.on} className={cls}>{inner}</button>;
        })}
      </div>
    </MotionConfig>
  );
}

function Check({ label, on, onChange }: { label: string; on: boolean; onChange: () => void }) {
  return <label className="flex cursor-pointer gap-2 py-1 text-sm"><input type="checkbox" checked={on} onChange={onChange} className="accent-ink" />{label}</label>;
}

/** Keeps children in place while they glide between grid and list layouts. */
export function Glide({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <MotionConfig reducedMotion="user">
      <motion.div layout="position" initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={spring} whileTap={{ scale: 0.98 }} className={className}>{children}</motion.div>
    </MotionConfig>
  );
}

type Cat = { name: string; slug: string; child: boolean };
type Props = { categories: Cat[]; brands: string[]; sorts: [string, string][]; defaultSort: string; maxPrice: number };

function Price({ max, lo, hi, commit }: { max: number; lo: number; hi: number; commit: (lo: number, hi: number) => void }) {
  const [v, setV] = useState([lo, hi]);
  useEffect(() => setV([lo, hi]), [lo, hi]);
  const done = () => { if (v[0] !== lo || v[1] !== hi) commit(v[0], v[1]); };
  const pct = (n: number) => (n / max) * 100;
  return (
    <div>
      <p className="mb-1 text-sm">₹{v[0].toLocaleString("en-IN")} to ₹{v[1].toLocaleString("en-IN")}</p>
      <div className="range">
        <span className="range-fill" style={{ left: pct(v[0]) + "%", right: 100 - pct(v[1]) + "%" }} />
        {[0, 1].map((i) => <input key={i} type="range" min={0} max={max} step={1} value={v[i]} aria-label={i ? "Maximum price" : "Minimum price"}
          onChange={(e) => { const n = Number(e.target.value); setV(i ? [v[0], Math.max(n, v[0])] : [Math.min(n, v[1]), v[1]]); }}
          onPointerUp={done} onKeyUp={done} onBlur={done} />)}
      </div>
    </div>
  );
}

function Panel({ categories, brands, sorts, defaultSort, maxPrice, go, sp }: Props & { go: (f: (p: URLSearchParams) => void) => void; sp: URLSearchParams }) {
  const id = useId();
  const cat = sp.get("c") ?? "", sort = sp.get("sort") ?? defaultSort, picked = sp.getAll("brand");
  const set = (k: string, v: string) => go((p) => (v ? p.set(k, v) : p.delete(k)));
  const group = (title: string, children: React.ReactNode) => <fieldset><legend className="mb-1 text-sm text-mute">{title}</legend>{children}</fieldset>;
  return (
    <MotionConfig reducedMotion="user">
      <div className="space-y-4">
        {group("Category", [{ name: "All products", slug: "", child: false }, ...categories].map((c) => (
          <button key={c.slug} type="button" onClick={() => set("c", c.slug)} aria-pressed={cat === c.slug} className={"relative block w-full py-1 pr-2 text-left text-sm transition-[padding] hover:pl-4 " + (c.child ? "pl-6" : "pl-3")}>
            {cat === c.slug && <motion.span layoutId={id} transition={spring} className="absolute inset-y-0 left-0 w-full border-l-2 border-accent bg-accent/10" />}
            <span className="relative">{c.name}</span>
          </button>
        )))}
        <label className="block"><span>Sort by</span><select value={sort} onChange={(e) => set("sort", e.target.value)}>{sorts.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
        {brands.length > 0 && group("Brand", brands.map((b) => <Check key={b} label={b} on={picked.includes(b)} onChange={() => go((p) => { p.delete("brand"); (picked.includes(b) ? picked.filter((x) => x !== b) : [...picked, b]).forEach((x) => p.append("brand", x)); })} />))}
        {group("Price", <Price max={maxPrice} lo={Math.min(Number(sp.get("min")) || 0, maxPrice)} hi={Math.min(Number(sp.get("max")) || maxPrice, maxPrice)}
          commit={(lo, hi) => go((p) => { lo > 0 ? p.set("min", String(lo)) : p.delete("min"); hi < maxPrice ? p.set("max", String(hi)) : p.delete("max"); })} />)}
        {group("Rating", <Segmented label="Minimum rating" items={[["", "Any"], ["3", "3★ +"], ["4", "4★ +"]].map(([k, l]) => ({ key: k || "any", label: l, on: (sp.get("rating") ?? "") === k, onPick: () => set("rating", k) }))} />)}
        <div>
          <Check label="In stock only" on={!!sp.get("stock")} onChange={() => set("stock", sp.get("stock") ? "" : "1")} />
          <Check label="On offer" on={!!sp.get("sale")} onChange={() => set("sale", sp.get("sale") ? "" : "1")} />
        </div>
        <button type="button" className="btn-line w-full" onClick={() => go((p) => ["brand", "min", "max", "rating", "stock", "sale", "sort"].forEach((k) => p.delete(k)))}>Clear filters</button>
      </div>
    </MotionConfig>
  );
}

/** Filters apply as soon as they're touched: a side list on desktop, a swipe-down sheet on phones. */
export function Filters(props: Props) {
  const router = useRouter(), path = usePathname(), search = useSearchParams();
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  // latest wanted URL, so quick taps don't overwrite each other
  const want = useRef(search.toString());
  useEffect(() => { if (!pending) want.current = search.toString(); }, [search, pending]);
  const drag = useDragControls();
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.body.style.overflow = "hidden"; addEventListener("keydown", esc);
    return () => { document.body.style.overflow = ""; removeEventListener("keydown", esc); };
  }, [open]);
  const [next, setNext] = useState<string | null>(null);
  const sp = new URLSearchParams(pending && next !== null ? next : search.toString());
  const go = (change: (p: URLSearchParams) => void) => {
    const p = new URLSearchParams(want.current);
    change(p); p.delete("page");
    want.current = p.toString();
    setNext(want.current);
    start(() => router.replace(path + "?" + p, { scroll: false }));
  };
  return (
    <>
      <aside aria-label="Filters" className={"hidden h-fit transition-opacity md:block " + (pending ? "opacity-60" : "")}><Panel {...props} go={go} sp={sp} /></aside>
      <button type="button" className="btn-line w-full md:hidden" onClick={() => setOpen(true)}>Filter and sort</button>
      <MotionConfig reducedMotion="user">
        <AnimatePresence>
          {open && (
            <div className="fixed inset-0 z-50 md:hidden">
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/35" onClick={() => setOpen(false)} />
              <motion.div role="dialog" aria-modal aria-label="Filter and sort" initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={spring}
                drag="y" dragControls={drag} dragListener={false} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.6 }} onDragEnd={(_, i) => i.offset.y > 120 && setOpen(false)}
                className="absolute inset-x-0 bottom-0 flex max-h-[85vh] flex-col rounded-t-3xl bg-paper">
                <div className="touch-none px-4 pb-2 pt-2" onPointerDown={(e) => drag.start(e)}>
                  <span className="mx-auto mb-2 block h-1.5 w-10 rounded-full bg-black/20" />
                  <div className="flex items-center justify-between"><h2>Filter and sort</h2><button type="button" autoFocus className="font-semibold text-accent" onClick={() => setOpen(false)}>Done</button></div>
                </div>
                <div className="overflow-y-auto overscroll-contain p-4"><Panel {...props} go={go} sp={sp} /></div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </MotionConfig>
    </>
  );
}

/** Sidebar links for the admin panel, with a sliding highlight. */
export function SideNav({ links }: { links: string[][] }) {
  const path = usePathname();
  const active = links.filter(([h]) => path === h || (h !== "/admin" && path.startsWith(h + "/"))).sort((a, b) => b[0].length - a[0].length)[0]?.[0];
  return (
    <MotionConfig reducedMotion="user">
      {links.map(([h, l]) => (
        <Link key={h} href={h} aria-current={active === h ? "page" : undefined} className={"relative rounded-lg px-2 py-1 transition-colors hover:text-white " + (active === h ? "text-white" : "")}>
          {active === h && <motion.span layoutId="side" transition={spring} className="absolute inset-0 rounded-lg bg-white/15" />}
          <span className="relative">{l}</span>
        </Link>
      ))}
    </MotionConfig>
  );
}

export function Heart({ on }: { on: boolean }) {
  return (
    <button aria-pressed={on} className="mt-1 flex items-center gap-1.5 text-sm underline underline-offset-4 hover:text-accent">
      <motion.span key={String(on)} initial={{ scale: on ? 0.4 : 1 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 12 }}>
        <svg viewBox="0 0 24 24" className="size-5 text-accent" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" aria-hidden><path d="M12 20S4 15 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z" /></svg>
      </motion.span>
      {on ? "In your wishlist" : "Add to wishlist"}
    </button>
  );
}
