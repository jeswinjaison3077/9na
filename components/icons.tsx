const P: Record<string, string> = {
  grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  list: "M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01",
  bolt: "M13 3 5 14h6l-1 7 8-11h-6z",
  shirt: "M8 4 3 7l2 5 3-1v9h8v-9l3 1 2-5-5-3q-4 4-8 0",
  home: "M3 11 12 4l9 7v9h-6v-6H9v6H3z",
  book: "M5 4h13v16H7a2 2 0 0 1-2-2zM5 18q0-2 2-2h11",
  tag: "M4 4h8l8 8-8 8-8-8zM8.5 8.5h.01",
  bag: "M5 8h14l1 12H4zM9 8V7a3 3 0 0 1 6 0v1",
  sliders: "M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4",
  check: "M5 12.5 10 17l9-10",
  chevron: "m9 5 7 7-7 7",
  heart: "M12 20S4 15 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 6 0 0 1 16 0",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4",
  chart: "M5 20V11M12 20V4M19 20v-6",
  box: "M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8",
  plus: "M12 5v14M5 12h14",
  folder: "M3 6h6l2 2h10v11H3z",
  truck: "M3 6h11v10H3zM14 10h4l3 3v3h-7M7 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM17 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z",
  image: "M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.500 9h.01",
  cash: "M3 6h18v12H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  undo: "M9 7 4 12l5 5M4 12h10a6 6 0 0 1 0 12",
};
export type IconName = keyof typeof P;
export function Icon({ name, className = "size-5" }: { name: string; className?: string }) {
  return <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={P[name] ?? P.tag} /></svg>;
}
export const categoryIcon = (name: string) =>
  /electr|audio|access|gadget/i.test(name) ? "bolt" : /fashion|men|cloth|wear/i.test(name) ? "shirt" : /home|kitchen/i.test(name) ? "home" : /book/i.test(name) ? "book" : "tag";
const HUES = ["#0a7aff", "#ff375f", "#ff9500", "#30a14e", "#8e5cf7", "#0f9bb8"];
/** Small coloured rounded square, like the rows in iOS Settings. */
export function IconTile({ name, i = 0 }: { name: string; i?: number }) {
  return <span className="grid size-7 shrink-0 place-items-center rounded-[8px] text-white" style={{ background: HUES[i % HUES.length] }}><Icon name={name} className="size-4" /></span>;
}
