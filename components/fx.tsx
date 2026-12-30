"use client";
/* Effects in the style of React Bits (reactbits.dev), written for this project. All respect reduced motion. */
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { animate, motion, useInView, useMotionValue, useReducedMotion, useSpring } from "framer-motion";

/** Headline that arrives word by word from behind a blur. */
export function BlurWords({ text }: { text: string }) {
  return <>{text.split(" ").map((w, i) => <span key={i}><span className="blur-word" style={{ animationDelay: `${i * 90}ms` }}>{w}</span> </span>)}</>;
}

/** Soft light that follows the pointer across a surface. */
export function Spotlight({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={"spotlight " + className} onPointerMove={(e) => {
      const r = e.currentTarget.getBoundingClientRect();
      e.currentTarget.style.setProperty("--x", e.clientX - r.left + "px");
      e.currentTarget.style.setProperty("--y", e.clientY - r.top + "px");
    }}>{children}</div>
  );
}

/** Pulls its content slightly towards the pointer. */
export function Magnet({ children }: { children: React.ReactNode }) {
  const still = useReducedMotion();
  const x = useSpring(useMotionValue(0), { stiffness: 220, damping: 16 }), y = useSpring(useMotionValue(0), { stiffness: 220, damping: 16 });
  return (
    <motion.span className="inline-block" style={{ x, y }} onPointerMove={(e) => {
      if (still || e.pointerType !== "mouse") return;
      const r = e.currentTarget.getBoundingClientRect();
      x.set((e.clientX - r.left - r.width / 2) * 0.25); y.set((e.clientY - r.top - r.height / 2) * 0.35);
    }} onPointerLeave={() => { x.set(0); y.set(0); }}>{children}</motion.span>
  );
}

/** A small burst wherever a button is pressed. */
export function ClickSpark() {
  const [sparks, setSparks] = useState<{ id: number; x: number; y: number }[]>([]);
  const still = useReducedMotion();
  useEffect(() => {
    if (still) return;
    let n = 0;
    const on = (e: PointerEvent) => {
      if (!(e.target as Element).closest?.("button, .btn, .btn-accent, .btn-light")) return;
      const s = { id: ++n, x: e.clientX, y: e.clientY };
      setSparks((all) => [...all, s]);
      setTimeout(() => setSparks((all) => all.filter((a) => a.id !== s.id)), 500);
    };
    addEventListener("pointerdown", on);
    return () => removeEventListener("pointerdown", on);
  }, [still]);
  return <div aria-hidden className="pointer-events-none fixed inset-0 z-[60]">{sparks.map((s) => (
    <span key={s.id} className="absolute" style={{ left: s.x, top: s.y }}>{[0, 45, 90, 135, 180, 225, 270, 315].map((d) => <i key={d} className="spark" style={{ "--r": d + "deg" } as React.CSSProperties} />)}</span>
  ))}</div>;
}

/** Number that counts up when it scrolls into view. */
export function CountUp({ value, rupee = false }: { value: number; rupee?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useInView(ref, { once: true });
  const still = useReducedMotion();
  const fmt = (v: number) => (rupee ? "₹" : "") + Math.round(v).toLocaleString("en-IN");
  useEffect(() => {
    if (!seen || still) return;
    const c = animate(0, value, { duration: 0.9, ease: "easeOut", onUpdate: (v) => { ref.current!.textContent = fmt(v); } });
    return () => c.stop();
  }, [seen, still, value]);
  return <span ref={ref}>{fmt(value)}</span>;
}

/** Endless strip. Pauses on hover or keyboard focus; the second copy is hidden from assistive tech. */
export function Marquee({ children }: { children: React.ReactNode }) {
  return (
    <div className="marquee">
      <div className="marquee-track"><div className="marquee-set">{children}</div><div className="marquee-set" aria-hidden inert>{children}</div></div>
    </div>
  );
}

/** Banner carousel with arrows and dots. Autoplay pauses on hover, focus and reduced motion. */
export function Carousel({ slides }: { slides: React.ReactNode[] }) {
  const [at, setAt] = useState(0);
  const [hold, setHold] = useState(false);
  const still = useReducedMotion();
  const n = slides.length;
  useEffect(() => {
    if (n < 2 || hold || still) return;
    const t = setInterval(() => setAt((a) => (a + 1) % n), 6000);
    return () => clearInterval(t);
  }, [n, hold, still]);
  if (!n) return null;
  const i = at % n;
  return (
    <section aria-roledescription="carousel" className="relative overflow-hidden rounded-xl" onPointerEnter={() => setHold(true)} onPointerLeave={() => setHold(false)} onFocus={() => setHold(true)} onBlur={() => setHold(false)}>
      <div className="grid">{slides.map((s, k) => <div key={k} inert={k !== i} className={"col-start-1 row-start-1 transition duration-700 " + (k === i ? "opacity-100" : "translate-x-6 opacity-0")}>{s}</div>)}</div>
      {n > 1 && <div className="absolute bottom-4 right-4 z-10 flex items-center gap-2">
        {slides.map((_, k) => <button key={k} onClick={() => setAt(k)} aria-label={`Banner ${k + 1}`} aria-current={k === i} className={"h-2 rounded-full transition-all " + (k === i ? "w-7 bg-white" : "w-2 bg-white/45")} />)}
      </div>}
    </section>
  );
}

/** Confirmation that slides up after an action. */
export function Toast({ message, href, action }: { message: string; href: string; action: string }) {
  const [open, setOpen] = useState(true);
  useEffect(() => { const t = setTimeout(() => setOpen(false), 4000); return () => clearTimeout(t); }, []);
  if (!open) return null;
  return (
    <motion.div initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="fixed inset-x-4 bottom-20 z-50 mx-auto flex max-w-sm items-center justify-between gap-4 rounded-lg bg-ink px-4 py-3 text-sm text-white sm:bottom-6">
      <span>✓ {message}</span><a href={href} className="font-semibold text-sun underline underline-offset-4">{action}</a>
    </motion.div>
  );
}

export function NavLink({ href, label, children, className }: { href: string; label: string; children: React.ReactNode; className: string }) {
  const on = usePathname() === href;
  return <a href={href} aria-current={on ? "page" : undefined} className={className + (on ? " text-accent" : "")}>{children}<span>{label}</span></a>;
}
