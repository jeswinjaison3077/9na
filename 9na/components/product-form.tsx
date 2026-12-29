"use client";
import { useEffect, useRef, useState } from "react";
import { saveProduct } from "@/lib/admin";
import { ActionForm } from "./ui";

const blank = { id: 0, sku: "", size: "", color: "", price: "", mrp: "", stock: 0 };

export function ProductForm({ p, variants, images, cats }: any) {
  const [rows, setRows] = useState<any[]>(variants.length ? variants : [{ ...blank }]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [drag, setDrag] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const show = () => setPreviews([...(file.current?.files ?? [])].map((f) => URL.createObjectURL(f)));
  useEffect(() => () => previews.forEach(URL.revokeObjectURL), [previews]);
  const set = (i: number, k: string, v: string) => setRows(rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  const text = (name: string, label: string, props: any = {}) => <label className="block"><span>{label}</span><input name={name} defaultValue={p?.[name]} {...props} /></label>;
  const area = (name: string, label: string, n = 3) => <label className="block"><span>{label}</span><textarea name={name} rows={n} defaultValue={p?.[name]} /></label>;
  return (
    <ActionForm action={saveProduct} className="space-y-6">
      <input type="hidden" name="id" value={p?.id ?? 0} />
      <input type="hidden" name="variants" value={JSON.stringify(rows)} />
      <section className="panel space-y-3">
        {text("name", "Product name", { required: true })}
        <div className="grid gap-3 sm:grid-cols-2">
          <label><span>Category or subcategory</span><select name="category" defaultValue={p?.category_id ?? ""}><option value="">Choose…</option>{cats.map((c: any) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
          {text("brand", "Brand")}
        </div>
        {area("description", "Description", 5)}{area("highlights", "Highlights (one per line)")}{area("specs", "Specifications (one per line, Name: value)")}
      </section>
      <section className="panel space-y-3"><h2>Price, stock and variants</h2>
        <p className="text-sm text-mute">One row for a simple product. Add rows for each size or colour.</p>
        {rows.map((r, i) => (
          <div key={i} className="grid grid-cols-2 items-end gap-2 border-b border-line pb-3 sm:grid-cols-[2fr_1fr_1fr_1fr_1fr_1fr_auto]">
            {[["sku", "SKU"], ["size", "Size"], ["color", "Colour"], ["price", "Price ₹"], ["mrp", "Original ₹"], ["stock", "Stock"]].map(([k, l]) => <label key={k}><span>{l}</span><input value={r[k]} type={["price", "mrp", "stock"].includes(k) ? "number" : "text"} min="0" step={k === "stock" ? 1 : "0.01"} required={["sku", "price", "stock"].includes(k)} onChange={(e) => set(i, k, e.target.value)} /></label>)}
            <div className="text-xs"><p className="text-moss">{Number(r.mrp) > Number(r.price) && Number(r.price) > 0 ? Math.round((1 - r.price / r.mrp) * 100) + "% off" : ""}</p>{rows.length > 1 && <button type="button" className="link" onClick={() => setRows(rows.filter((_, j) => j !== i))}>Remove</button>}</div>
          </div>
        ))}
        <button type="button" className="btn-line" onClick={() => setRows([...rows, { ...rows.at(-1), id: 0, sku: "" }])}>Add variant</button>
      </section>
      <section className="panel space-y-3"><h2>Images</h2>
        {images.length > 0 && <div className="flex flex-wrap gap-3">{images.map((id: number, i: number) => <div key={id} className="w-24 text-xs"><img src={"/img/" + id} alt="" className="size-24 object-cover" /><label className="flex gap-1"><input type="radio" name="main" value={id} defaultChecked={i === 0} />Main</label><label className="flex gap-1"><input type="checkbox" name="remove" value={id} />Remove</label></div>)}</div>}
        <div onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); file.current!.files = e.dataTransfer.files; show(); }}
          className={"border-2 border-dashed p-6 text-center text-sm " + (drag ? "border-accent" : "border-line")}>
          Drag images here, or <input ref={file} type="file" name="images" multiple accept="image/jpeg,image/png,image/webp" onChange={show} aria-label="Product images" />
          <p className="text-mute">JPG, PNG or WebP, up to 8 MB each, 25 MB per save.</p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">{previews.map((u) => <img key={u} src={u} alt="New upload preview" className="size-20 object-cover" />)}</div>
        </div>
      </section>
      <section className="panel space-y-3"><h2>Details</h2>
        <div className="grid gap-3 sm:grid-cols-2">{text("warranty", "Warranty")}{text("dimensions", "Weight and dimensions")}{text("tags", "Tags (help search)")}{text("publish_at", "Publish at (IST, optional)", { type: "datetime-local" })}{text("seo_title", "SEO title")}{text("seo_description", "SEO description")}</div>
        <div className="flex flex-wrap gap-6 text-sm">{[["returnable", "Returnable"], ["featured", "Featured"], ["bestseller", "Bestseller"]].map(([n, l]) => <label key={n} className="flex gap-2"><input type="checkbox" name={n} defaultChecked={p ? p[n] : n === "returnable"} />{l}</label>)}</div>
      </section>
      <div className="flex gap-3"><button className="btn-accent" name="intent" value="publish">Publish</button><button className="btn-line" name="intent" value="draft">{p?.status === "published" ? "Unpublish to draft" : "Save as draft"}</button></div>
    </ActionForm>
  );
}
