"use client";
import { startTransition, useActionState, useEffect, useState } from "react";
import { motion, MotionConfig } from "framer-motion";
import type { State } from "@/lib/actions";

/** Form bound to a server action. Keeps typed values when the server returns an error. */
export function ActionForm({ action, children, className, confirm, success }: { success?: React.ReactNode; action: (s: State, f: FormData) => Promise<State>; children: React.ReactNode; className?: string; confirm?: string }) {
  const [state, run, pending] = useActionState(action, {});
  return (
    <form className={className} onSubmit={(e) => {
      e.preventDefault();
      const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
      if (confirm && !window.confirm(confirm)) return;
      const data = new FormData(e.currentTarget, submitter);
      startTransition(() => run(data));
    }}>
      <fieldset disabled={pending} className="contents">{children}</fieldset>
      {!pending && state.ok && success ? <div key={state.at}>{success}</div> : null}
      <p role="status" className={`min-h-5 text-sm ${state.error ? "text-accent" : "text-moss"}`}>{pending ? "Working…" : state.error ?? state.ok}</p>
    </form>
  );
}

export function ConfirmButton({ message, children, ...p }: { message: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button {...p} onClick={(e) => { if (!window.confirm(message)) e.preventDefault(); }}>{children}</button>;
}

export function Reveal({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  return (
    <MotionConfig reducedMotion="user">
      <motion.div initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-40px" }} transition={{ duration: 0.35, delay }}>
        {children}
      </motion.div>
    </MotionConfig>
  );
}

export function SearchBox({ initial = "" }: { initial?: string }) {
  const [term, setTerm] = useState(initial);
  const [open, setOpen] = useState(false);
  const [hits, setHits] = useState<any[]>([]);
  const [history, setHistory] = useState<string[]>([]);
  useEffect(() => {
    if (term.trim().length < 2) return setHits([]);
    const ac = new AbortController();
    const t = setTimeout(() => fetch("/api/suggest?q=" + encodeURIComponent(term), { signal: ac.signal }).then((r) => r.json()).then(setHits).catch(() => {}), 180);
    return () => { clearTimeout(t); ac.abort(); };
  }, [term]);
  const load = () => { try { setHistory(JSON.parse(localStorage.getItem("searches") || "[]")); } catch {} setOpen(true); };
  const remember = () => { try { if (term.trim()) localStorage.setItem("searches", JSON.stringify([term.trim(), ...history.filter((h) => h !== term.trim())].slice(0, 5))); } catch {} };
  return (
    <form action="/shop" onSubmit={remember} className="relative w-full" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }} onFocus={load}>
      <input name="q" type="search" value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Search products, brands, categories" aria-label="Search" autoComplete="off" />
      {open && (hits.length > 0 || (term.length < 2 && history.length > 0)) && (
        <div onMouseDown={(e) => e.preventDefault()} className="absolute inset-x-0 top-full z-40 mt-1 rounded-sm border border-line bg-white py-1 text-sm">
          {term.length < 2 ? history.map((h) => <a key={h} href={"/shop?q=" + encodeURIComponent(h)} className="block px-3 py-2 text-mute hover:bg-paper">{h}</a>)
            : hits.map((h) => (
              <a key={h.id} href={"/p/" + h.slug} className="flex items-center gap-3 px-3 py-2 hover:bg-paper">
                {h.image_id ? <img src={"/img/" + h.image_id} alt="" className="size-10 object-cover" /> : <span className="size-10 bg-tile" />}
                <span className="flex-1 truncate">{h.name}</span><span className="text-mute">₹{(h.price / 100).toLocaleString("en-IN")}</span>
              </a>
            ))}
        </div>
      )}
    </form>
  );
}
