"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { AnimatePresence, motion, MotionConfig, useDragControls } from "framer-motion";
import { Icon, IconTile } from "./icons";

const spring = { type: "spring", stiffness: 420, damping: 34 } as const;

/** Segmented control with a pill that slides to the selected option. */
export function Segmented({ label, items }: { label: string; items: { key: string; label: string; icon?: string; on: boolean; onPick?: () => void; href?: string }[] }) {
  const id = useId();
  return (
    <MotionConfig reducedMotion="user">
      <div role="group" aria-label={label} className="inline-flex w-full rounded-[10px] bg-black/[.07] p-0.5">
        {items.map((it) => {
          const inner = <>{it.on && <motion.span layoutId={id} transition={spring} className="absolute inset-0 rounded-lg bg-white shadow-sm" />}<span className="relative flex items-center justify-center gap-1.5">{it.icon && <Icon name={it.icon} className="size-4" />}{it.label}</span></>;
          const cls = "relative flex-1 whitespace-nowrap px-3 py-1.5 text-center text-sm font-medium";
          return it.href ? <Link key={it.key} href={it.href} scroll={false} aria-current={it.on || undefined} className={cls}>{inner}</Link>
            : <button key={it.key} type="button" onClick={it.onPick} aria-pressed={it.on} className={cls}>{inner}</button>;
        })}
      </div>
    </MotionConfig>
  );
}

function Switch({ label, on, onChange }: { label: string; on: boolean; onChange: () => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={onChange} className="row justify-between">
      <span>{label}</span>
      <span className={"flex h-[26px] w-[44px] rounded-full p-0.5 transition-colors " + (on ? "justify-end bg-[#34c759]" : "justify-start bg-black/15")}><motion.span layout transition={spring} className="size-[22px] rounded-full bg-white shadow" /></span>
    </button>
  );
}

/** Keeps children in place while they glide between grid and list layouts. */
export function Glide({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <MotionConfig reducedMotion="user">
      <motion.div layout="position" initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={spring} whileTap={{ scale: 0.98 }} className={className}>{children}</motion.div>
    </MotionConfig>
  );
}

type Cat = { name: string; slug: string; icon: string; child: boolean };
type Props = { categories: Cat[]; brands: string[]; sorts: [string, string][]; defaultSort: string; maxPrice: number };

function Price({ max, lo, hi, commit }: { max: number; lo: number; hi: number; commit: (lo: number, hi: number) => void }) {
  const [v, setV] = useState([lo, hi]);
  useEffect(() => setV([lo, hi]), [lo, hi]);
  const done = () => { if (v[0] !== lo || v[1] !== hi) commit(v[0], v[1]); };
  const pct = (n: number) => (n / max) * 100;
  return (
    <div className="px-4 py-3">
      <p className="mb-3 text-sm font-medium">₹{v[0].toLocaleString("en-IN")} to ₹{v[1].toLocaleString("en-IN")}</p>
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
  const group = (title: string, children: React.ReactNode) => <section><h3 className="mb-1.5 px-4 text-[13px] font-semibold text-mute">{title}</h3><div className="group-list">{children}</div></section>;
  return (
    <MotionConfig reducedMotion="user">
      <div className="space-y-5">
        {group("Categories", [{ name: "All products", slug: "", icon: "grid", child: false }, ...categories].map((c, i) => (
          <button key={c.slug} type="button" onClick={() => set("c", c.slug)} aria-pressed={cat === c.slug} className={"row relative " + (c.child ? "pl-10" : "")}>
            {cat === c.slug && <motion.span layoutId={id + "cat"} transition={spring} className="absolute inset-0 bg-accent/10" />}
            {!c.child && <IconTile name={c.icon} i={i} />}
            <span className="relative flex-1 text-left">{c.name}</span>
            <Icon name="chevron" className={"size-4 transition-transform " + (cat === c.slug ? "rotate-90 text-accent" : "text-black/25")} />
          </button>
        )))}
        {group("Sort by", sorts.map(([k, l]) => (
          <button key={k} type="button" onClick={() => set("sort", k)} aria-pressed={sort === k} className="row justify-between">
            {l}<AnimatePresence initial={false}>{sort === k && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="text-accent"><Icon name="check" className="size-4" /></motion.span>}</AnimatePresence>
          </button>
        )))}
        {brands.length > 0 && group("Brand", brands.map((b) => <Switch key={b} label={b} on={picked.includes(b)} onChange={() => go((p) => { p.delete("brand"); (picked.includes(b) ? picked.filter((x) => x !== b) : [...picked, b]).forEach((x) => p.append("brand", x)); })} />))}
        {group("Price", <Price max={maxPrice} lo={Math.min(Number(sp.get("min")) || 0, maxPrice)} hi={Math.min(Number(sp.get("max")) || maxPrice, maxPrice)}
          commit={(lo, hi) => go((p) => { lo > 0 ? p.set("min", String(lo)) : p.delete("min"); hi < maxPrice ? p.set("max", String(hi)) : p.delete("max"); })} />)}
        {group("Rating", <div className="p-2"><Segmented label="Minimum rating" items={[["", "Any"], ["3", "3★ +"], ["4", "4★ +"]].map(([k, l]) => ({ key: k || "any", label: l, on: (sp.get("rating") ?? "") === k, onPick: () => set("rating", k) }))} /></div>)}
        {group("More", <>
          <Switch label="In stock only" on={!!sp.get("stock")} onChange={() => set("stock", sp.get("stock") ? "" : "1")} />
          <Switch label="On offer" on={!!sp.get("sale")} onChange={() => set("sale", sp.get("sale") ? "" : "1")} />
        </>)}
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
  const sp = new URLSearchParams(search.toString());
  const go = (change: (p: URLSearchParams) => void) => {
    const p = new URLSearchParams(want.current);
    change(p); p.delete("page");
    want.current = p.toString();
    start(() => router.replace(path + "?" + p, { scroll: false }));
  };
  return (
    <>
      <aside aria-label="Filters" className={"hidden h-fit transition-opacity md:block " + (pending ? "opacity-60" : "")}><Panel {...props} go={go} sp={sp} /></aside>
      <button type="button" className="btn-line w-full bg-white md:hidden" onClick={() => setOpen(true)}><Icon name="sliders" className="size-4" />Filter and sort</button>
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
export function SideNav({ links }: { links: [string, string, string][] }) {
  const path = usePathname();
  const active = links.filter(([h]) => path === h || (h !== "/admin" && path.startsWith(h + "/"))).sort((a, b) => b[0].length - a[0].length)[0]?.[0];
  return (
    <MotionConfig reducedMotion="user">
      {links.map(([h, l, icon], i) => (
        <Link key={h} href={h} aria-current={active === h ? "page" : undefined} className="relative flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-ink hover:bg-black/5">
          {active === h && <motion.span layoutId="side" transition={spring} className="absolute inset-0 rounded-xl bg-accent/10" />}
          <IconTile name={icon} i={i} /><span className="relative">{l}</span>
        </Link>
      ))}
    </MotionConfig>
  );
}

export function Heart({ on }: { on: boolean }) {
  return (
    <button aria-pressed={on} className="mt-3 flex items-center gap-2 text-sm font-medium text-accent">
      <motion.span key={String(on)} initial={{ scale: on ? 0.4 : 1 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 12 }}>
        <svg viewBox="0 0 24 24" className="size-6" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" aria-hidden><path d="M12 20S4 15 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z" /></svg>
      </motion.span>
      {on ? "In your wishlist" : "Add to wishlist"}
    </button>
  );
}
