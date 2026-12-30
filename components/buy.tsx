"use client";
import { useState } from "react";
import { addToCart } from "@/lib/actions";
import { ActionForm } from "./ui";
import { Art } from "./art";
import { Toast } from "./fx";

type V = { id: number; sku: string; size: string; color: string; price: number; mrp: number; stock: number; image_id: number | null };
const inr = (p: number) => "₹" + (p / 100).toLocaleString("en-IN");

export function ProductBuy({ name, images, variants, children, header }: { name: string; images: number[]; variants: V[]; header: React.ReactNode; children: React.ReactNode }) {
  const [v, setV] = useState(variants.find((x) => x.stock > 0) ?? variants[0]);
  const [img, setImg] = useState(v.image_id ?? images[0]);
  const [zoom, setZoom] = useState<string | null>(null);
  const pick = (key: "size" | "color", value: string) => {
    const other = key === "size" ? "color" : "size";
    const next = variants.find((x) => x[key] === value && x[other] === v[other]) ?? variants.find((x) => x[key] === value)!;
    setV(next); if (next.image_id) setImg(next.image_id);
  };
  const discount = Math.round((1 - v.price / v.mrp) * 100);
  return (
    <div className="grid gap-8 md:grid-cols-2">
      <div>
        <div className="group aspect-square overflow-hidden rounded-xl bg-tile"
          onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setZoom(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`); }}
          onMouseLeave={() => setZoom(null)}>
          {img ? <img key={img} src={"/img/" + img} alt={name} className="rise size-full object-contain p-[6%] drop-shadow-xl transition-transform duration-200" style={zoom ? { transform: "scale(2)", transformOrigin: zoom } : undefined} />
            : <Art name={name} className="size-full" />}
        </div>
        {images.length > 1 && <div className="mt-2 flex gap-2 overflow-x-auto">{images.map((i) => (
          <button key={i} onClick={() => setImg(i)} aria-label="Show image" className={"size-16 shrink-0 border " + (i === img ? "border-ink" : "border-line")}><img src={"/img/" + i} alt="" className="size-full object-cover" /></button>
        ))}</div>}
      </div>
      <div>
        {header}
        <p className="mt-4 text-2xl font-semibold">{inr(v.price)} {discount > 0 && <span className="text-base font-normal"><s className="text-mute">{inr(v.mrp)}</s> <span className="text-moss">{discount}% off</span></span>}</p>
        <p className="text-xs text-mute">SKU {v.sku}</p>
        {(["color", "size"] as const).map((key) => {
          const values = [...new Set(variants.map((x) => x[key]).filter(Boolean))];
          return values.length > 0 && (
            <div key={key} className="mt-4"><p className="mb-1 text-sm capitalize text-mute">{key === "color" ? "Colour" : "Size"}</p>
              <div className="flex flex-wrap gap-2">{values.map((x) => <button key={x} onClick={() => pick(key, x)} aria-pressed={v[key] === x} className={"rounded-full border px-4 py-2 text-sm transition active:scale-95 " + (v[key] === x ? "border-ink bg-ink text-white" : "border-line bg-white")}>{x}</button>)}</div>
            </div>
          );
        })}
        <p className={"mt-4 text-sm " + (v.stock ? "text-moss" : "text-accent")}>{v.stock === 0 ? "Out of stock" : v.stock <= 5 ? `Only ${v.stock} left` : "In stock"}</p>
        <ActionForm action={addToCart} className="mt-2" success={<Toast message="Added to cart" href="/cart" action="View cart" />}>
          <input type="hidden" name="variant" value={v.id} />
          <div className="flex flex-wrap gap-2">
            <select name="qty" aria-label="Quantity" className="!w-20">{Array.from({ length: Math.max(1, Math.min(10, v.stock)) }, (_, i) => <option key={i}>{i + 1}</option>)}</select>
            <button className="btn flex-1" disabled={!v.stock}>Add to cart</button>
            <button className="btn-accent flex-1" name="buy" value="1" disabled={!v.stock}>Buy now</button>
          </div>
        </ActionForm>
        {children}
      </div>
    </div>
  );
}

export function PinCheck() {
  const [msg, setMsg] = useState("");
  return (
    <form className="mt-4" onSubmit={(e) => {
      e.preventDefault();
      const pin = String(new FormData(e.currentTarget).get("pin"));
      const d = new Date(Date.now() + (pin.startsWith("6") ? 3 : 6) * 86400_000);
      setMsg(/^[1-9]\d{5}$/.test(pin) ? "Estimated delivery by " + d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" }) : "Enter a valid 6-digit PIN code.");
    }}>
      <div className="flex gap-2"><input name="pin" inputMode="numeric" placeholder="Delivery PIN code" aria-label="Delivery PIN code" className="!w-44" /><button className="btn-line">Check</button></div>
      <p className="mt-1 text-sm text-mute" role="status">{msg}</p>
    </form>
  );
}
