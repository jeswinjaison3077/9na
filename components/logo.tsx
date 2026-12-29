export function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 font-display text-2xl font-extrabold tracking-tighter">
      <svg viewBox="0 0 24 24" className="size-6" aria-hidden><rect width="24" height="24" rx="2" fill="#c23d17" /><path d="M12 5a5 5 0 1 0 1.6 9.7L11 19h3.6l2.7-5A5 5 0 0 0 12 5Zm0 3a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z" fill="#fff" /></svg>
      <span className={light ? "text-white" : "text-ink"}>9NA</span>
    </span>
  );
}
