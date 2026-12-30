/* Original line illustrations, shown when a product or category has no photo. Upload a photo in /admin to replace one. */
const SHAPES: Record<string, React.ReactNode> = {
  headphones: <><path d="M45 115V98a55 55 0 0 1 110 0v17" /><rect x="35" y="108" width="28" height="48" rx="12" className="f" /><rect x="137" y="108" width="28" height="48" rx="12" className="f" /></>,
  speaker: <><rect x="55" y="35" width="90" height="130" rx="22" className="f" /><circle cx="100" cy="118" r="28" /><circle cx="100" cy="66" r="11" /></>,
  charger: <><rect x="65" y="75" width="70" height="85" rx="12" className="f" /><path d="M82 75V45M118 75V45M104 98l-14 22h20l-14 22" /></>,
  keyboard: <><rect x="25" y="65" width="150" height="75" rx="10" className="f" /><path d="M42 85h6m14 0h6m14 0h6m14 0h6m14 0h6m14 0h6M42 103h6m14 0h6m14 0h6m14 0h6m14 0h6m14 0h6M62 122h76" /></>,
  shirt: <><path d="M75 40 40 60l15 32 15-7v75h60V85l15 7 15-32-35-20q-25 25-50 0Z" className="f" /><path d="M100 55v105M100 80h.1M100 105h.1M100 130h.1" /></>,
  tee: <><path d="M75 42 38 62l15 32 17-8v72h60V86l17 8 15-32-37-20q-5 18-25 18T75 42Z" className="f" /></>,
  bottle: <><path d="M82 35h36v20l12 18v82q0 10-10 10H80q-10 0-10-10V73l12-18Z" className="f" /><path d="M82 55h36M70 100h60M70 128h60" /></>,
  pan: <><circle cx="82" cy="105" r="52" className="f" /><circle cx="82" cy="105" r="36" /><path d="m130 85 48-24 7 13-50 25" /></>,
  book: <><path d="M55 40h80q10 0 10 10v110H65q-10 0-10-10Z" className="f" /><path d="M55 150q0-10 10-10h80M75 40v100M95 68h32M95 84h22" /></>,
  lamp: <><path d="m75 45-30 45h75l-20-45Z" className="f" /><path d="M88 90l32 70M85 165h70" /></>,
  home: <><path d="m40 95 60-52 60 52v68H40Z" className="f" /><path d="M85 163v-42h30v42" /></>,
  bag: <><path d="M55 75h90l8 88H47Z" className="f" /><path d="M75 90V65a25 25 0 0 1 50 0v25" /></>,
};
const MATCH: [RegExp, string][] = [
  [/headphone|earbud|earphone|audio/i, "headphones"], [/speaker/i, "speaker"], [/charger|adapter|cable|power|electronic/i, "charger"],
  [/keyboard|mouse|laptop|accessor/i, "keyboard"], [/shirt(?!.*tee)|oxford|fashion|men|women/i, "shirt"], [/\btee\b|t-shirt/i, "tee"],
  [/bottle|flask/i, "bottle"], [/pan\b|cook|kitchen/i, "pan"], [/book|journal|stationery/i, "book"], [/lamp|light/i, "lamp"], [/home|decor/i, "home"],
];
const TINTS = ["#ffe3d3", "#d9ecdf", "#dce6fb", "#fdf0c4", "#eee0f7", "#d6eef0"];

export function Art({ name, className = "" }: { name: string; className?: string }) {
  const key = [/tee\b|t-shirt/i.test(name) ? "tee" : null, ...MATCH.filter(([r]) => r.test(name)).map(([, k]) => k)].find(Boolean) ?? "bag";
  const tint = TINTS[[...name].reduce((s, c) => s + c.charCodeAt(0), 0) % TINTS.length];
  return (
    <svg viewBox="0 0 200 200" role="img" aria-label={name} preserveAspectRatio="xMidYMid meet" className={"art " + className} style={{ background: tint }}>
      <circle cx="100" cy="102" r="74" fill="#fff" opacity=".55" />
      <ellipse cx="100" cy="174" rx="52" ry="5" fill="#16201b" opacity=".1" />
      <g className="art-item">{SHAPES[key]}</g>
    </svg>
  );
}
