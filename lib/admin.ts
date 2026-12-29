"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import sharp from "sharp";
import { q, tx, Q } from "./db";
import { requireAdmin } from "./auth";
import { setOrderStatus, slugify } from "./store";
import type { State } from "./actions";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const paise = (v: any) => Math.round(Number(v) * 100);
const done = () => revalidatePath("/", "layout");

async function processImages(files: FormDataEntryValue[]) {
  const out: Buffer[] = [];
  for (const f of files) {
    if (!(f instanceof File) || !f.size) continue;
    if (!["image/jpeg", "image/png", "image/webp"].includes(f.type) || f.size > 8e6) throw new Error(`${f.name}: use JPG, PNG or WebP under 8 MB.`);
    try {
      out.push(await sharp(Buffer.from(await f.arrayBuffer())).rotate().resize(1600, 1600, { fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer());
    } catch { throw new Error(`${f.name} is not a readable image.`); }
  }
  return out;
}
const storeImage = async (db: Q, data: Buffer) => (await db("insert into images(mime,data) values('image/webp',$1) returning id", [data]))[0].id as number;

async function freeSlug(db: Q, table: "products" | "categories", name: string, id = 0) {
  const base = slugify(name);
  for (let i = 1; ; i++) {
    const s = i === 1 ? base : `${base}-${i}`;
    if (!(await db(`select 1 from ${table} where slug=$1 and id<>$2`, [s, id])).length) return s;
  }
}

export async function saveProduct(_: State, f: FormData): Promise<State> {
  await requireAdmin();
  let id = Number(f.get("id")) || 0;
  try {
    const name = str(f, "name");
    const category = Number(f.get("category")) || null;
    const status = str(f, "intent") === "publish" ? "published" : "draft";
    if (name.length < 2) throw new Error("Give the product a name.");
    if (status === "published" && !category) throw new Error("Choose a category before publishing.");
    const variants = (JSON.parse(str(f, "variants") || "[]") as any[]).map((v) => ({
      id: Number(v.id) || 0, sku: String(v.sku ?? "").trim(), size: String(v.size ?? "").trim(), color: String(v.color ?? "").trim(),
      price: paise(v.price), mrp: paise(v.mrp || v.price), stock: Number(v.stock),
    }));
    if (!variants.length) throw new Error("Add at least one variant with a price and stock.");
    for (const v of variants) {
      if (!v.sku) throw new Error("Every variant needs a SKU.");
      if (!(v.price > 0) || !(v.mrp >= v.price)) throw new Error(`${v.sku}: price must be above 0 and not above the original price.`);
      if (!Number.isInteger(v.stock) || v.stock < 0) throw new Error(`${v.sku}: stock must be a whole number, 0 or more.`);
    }
    const files = await processImages(f.getAll("images"));
    const when = str(f, "publish_at");
    const fields = [name, str(f, "brand"), category, str(f, "description"), str(f, "highlights"), str(f, "specs"), str(f, "tags"),
      str(f, "warranty"), f.get("returnable") === "on", str(f, "dimensions"), str(f, "seo_title"), str(f, "seo_description"), status,
      when ? new Date(when + "+05:30").toISOString() : null, f.get("featured") === "on", f.get("bestseller") === "on"];
    const cols = "name,brand,category_id,description,highlights,specs,tags,warranty,returnable,dimensions,seo_title,seo_description,status,publish_at,featured,bestseller".split(",");
    id = await tx(async (db) => {
      let pid = id;
      if (pid) {
        await db(`update products set ${cols.map((c, i) => `${c}=$${i + 2}`).join(",")}, updated_at=now() where id=$1`, [pid, ...fields]);
      } else {
        const [r] = await db(`insert into products(${cols},slug) values(${[...cols, "slug"].map((_, i) => "$" + (i + 1))}) returning id`,
          [...fields, await freeSlug(db, "products", name)]);
        pid = r.id;
      }
      const kept: number[] = [];
      for (const v of variants) {
        const [clash] = await db("select id from variants where sku=$1 and id<>$2", [v.sku, v.id]);
        if (clash) throw new Error(`SKU ${v.sku} is already in use.`);
        const [old] = v.id ? await db("select stock from variants where id=$1 and product_id=$2 for update", [v.id, pid]) : [];
        if (old) {
          await db("update variants set sku=$2,size=$3,color=$4,price=$5,mrp=$6,stock=$7,active=true where id=$1", [v.id, v.sku, v.size, v.color, v.price, v.mrp, v.stock]);
          if (old.stock !== v.stock) await db("insert into inventory_log(variant_id,change,reason) values($1,$2,'admin edit')", [v.id, v.stock - old.stock]);
          kept.push(v.id);
        } else {
          const [r] = await db("insert into variants(product_id,sku,size,color,price,mrp,stock) values($1,$2,$3,$4,$5,$6,$7) returning id", [pid, v.sku, v.size, v.color, v.price, v.mrp, v.stock]);
          await db("insert into inventory_log(variant_id,change,reason) values($1,$2,'created')", [r.id, v.stock]);
          kept.push(r.id);
        }
      }
      // removed variants are retired, not deleted, so past orders stay linked
      await db("update variants set active=false where product_id=$1 and not (id = any($2::int[]))", [pid, kept]);
      for (const x of f.getAll("remove")) await db("delete from product_images where product_id=$1 and image_id=$2", [pid, Number(x)]);
      let [{ pos }] = await db("select coalesce(max(position),0)::int pos from product_images where product_id=$1", [pid]);
      for (const data of files) await db("insert into product_images(product_id,image_id,position) values($1,$2,$3)", [pid, await storeImage(db, data), ++pos]);
      const main = Number(f.get("main")) || 0;
      if (main) await db("update product_images set position=0 where product_id=$1 and image_id=$2", [pid, main]);
      return pid;
    });
  } catch (e: any) { return { error: e.message }; }
  done();
  redirect(`/admin/products/${id}?saved=${str(f, "intent") === "publish" ? "published" : "draft"}`);
}

export async function productBulk(f: FormData) {
  await requireAdmin();
  const ids = f.getAll("ids").map(Number).filter(Boolean);
  const op = str(f, "op"), n = str(f, "value") === "" ? NaN : Number(f.get("value"));
  if (!ids.length) return;
  await tx(async (db) => {
    if (op === "publish") await db("update products set status='published',updated_at=now() where id=any($1::int[]) and category_id is not null", [ids]);
    if (op === "unpublish") await db("update products set status='draft',updated_at=now() where id=any($1::int[])", [ids]);
    if (op === "delete") await db("update products set status='archived',updated_at=now() where id=any($1::int[])", [ids]);
    if (op === "stock" && Number.isInteger(n) && n >= 0) {
      await db("insert into inventory_log(variant_id,change,reason) select id,$2::int-stock,'bulk update' from variants where product_id=any($1::int[]) and active", [ids, n]);
      await db("update variants set stock=$2 where product_id=any($1::int[]) and active", [ids, n]);
    }
    // value is a percentage change, e.g. -10 or 5
    if (op === "price" && n > -90 && n < 500) await db("update variants set price=greatest(100,round(price*(100+$2::numeric)/100)::int), mrp=greatest(mrp,round(price*(100+$2::numeric)/100)::int) where product_id=any($1::int[])", [ids, n]);
  });
  done();
}

export async function duplicateProduct(f: FormData) {
  await requireAdmin();
  const src = Number(f.get("id")) || 0;
  const id = await tx(async (db) => {
    const [p] = await db("select name from products where id=$1", [src]);
    const name = p.name + " (copy)";
    const cols = "brand,category_id,description,highlights,specs,tags,warranty,returnable,dimensions,seo_title,seo_description";
    const [r] = await db(`insert into products(name,slug,${cols}) select $2,$3,${cols} from products where id=$1 returning id`, [src, name, await freeSlug(db, "products", name)]);
    await db("insert into product_images select $2,image_id,position from product_images where product_id=$1", [src, r.id]);
    await db("insert into variants(product_id,sku,size,color,price,mrp,stock) select $2,sku||'-C'||$2,size,color,price,mrp,0 from variants where product_id=$1 and active", [src, r.id]);
    return r.id;
  });
  redirect(`/admin/products/${id}`);
}

export async function saveCategory(_: State, f: FormData): Promise<State> {
  await requireAdmin();
  const id = Number(f.get("id")) || 0, name = str(f, "name"), parent = Number(f.get("parent")) || null;
  try {
    if (str(f, "op") === "delete") {
      const used = await q("select 1 from products where category_id=$1 union all select 1 from categories where parent_id=$1", [id]);
      if (used.length) throw new Error("Move its products (including deleted ones) and subcategories first.");
      await q("delete from categories where id=$1", [id]);
    } else {
      if (!name) throw new Error("Name is required.");
      if (parent) {
        const [p] = await q("select parent_id from categories where id=$1", [parent]);
        const kids = await q("select 1 from categories where parent_id=$1", [id]);
        if (parent === id || p?.parent_id || (id && kids.length)) throw new Error("Categories nest one level deep.");
      }
      const [img] = await processImages([f.get("image")!]);
      const image = img ? await storeImage(q, img) : null;
      const args = [name, parent, str(f, "description"), Number(f.get("position")) || 0, image];
      if (id) await q("update categories set name=$2,parent_id=$3,description=$4,position=$5,image_id=coalesce($6,image_id) where id=$1", [id, ...args]);
      else await q("insert into categories(name,parent_id,description,position,image_id,slug) values($1,$2,$3,$4,$5,$6)", [...args, await freeSlug(q, "categories", name)]);
    }
  } catch (e: any) { return { error: e.message }; }
  done();
  return { ok: "Saved" };
}

export async function orderStatus(f: FormData) {
  await requireAdmin();
  const id = Number(f.get("id")) || 0;
  const tracking = str(f, "tracking");
  await tx(async (db) => {
    await db("update orders set tracking=$2 where id=$1", [id, tracking]);
    if (str(f, "status")) await setOrderStatus(db, id, str(f, "status"), str(f, "note"));
  });
  done();
}

export async function saveCoupon(_: State, f: FormData): Promise<State> {
  await requireAdmin();
  const code = str(f, "code").toUpperCase(), kind = str(f, "kind");
  if (str(f, "op") === "toggle") await q("update coupons set active=not active where code=$1", [code]);
  else {
    const value = kind === "flat" ? paise(f.get("value")) : Number(f.get("value")) || 0;
    if (!/^[A-Z0-9]{3,20}$/.test(code) || !["percent", "flat", "shipping"].includes(kind) || value < 0 || (kind === "percent" && (value < 1 || value > 90)))
      return { error: "Use a 3–20 character code; percentages from 1 to 90." };
    const exp = str(f, "expires");
    await q(`insert into coupons(code,kind,value,min_total,first_order,expires_at) values($1,$2,$3,$4,$5,$6)
      on conflict(code) do update set kind=$2,value=$3,min_total=$4,first_order=$5,expires_at=$6,active=true`,
      [code, kind, Math.round(value), paise(f.get("min")) || 0, f.get("first") === "on", exp ? exp + "T23:59:59+05:30" : null]);
  }
  done();
  return { ok: "Saved" };
}

export async function saveBanner(_: State, f: FormData): Promise<State> {
  await requireAdmin();
  const id = Number(f.get("id")) || 0;
  try {
    if (str(f, "op") === "delete") await q("delete from banners where id=$1", [id]);
    else {
      const link = str(f, "link") || "/shop";
      if (!str(f, "title") || !/^\/(?!\/)/.test(link)) throw new Error("Add a title, and a link that starts with /.");
      const [img] = await processImages([f.get("image")!]);
      const args = [str(f, "title"), str(f, "subtitle"), link, Number(f.get("position")) || 0, f.get("active") === "on", img ? await storeImage(q, img) : null];
      if (id) await q("update banners set title=$2,subtitle=$3,link=$4,position=$5,active=$6,image_id=coalesce($7,image_id) where id=$1", [id, ...args]);
      else await q("insert into banners(title,subtitle,link,position,active,image_id) values($1,$2,$3,$4,$5,$6)", args);
    }
  } catch (e: any) { return { error: e.message }; }
  done();
  return { ok: "Saved" };
}

export async function saveHome(_: State, f: FormData): Promise<State> {
  await requireAdmin();
  const sections = ["featured", "categories", "bestsellers", "new", "deals"]
    .filter((s) => f.get("on_" + s) === "on").sort((a, b) => Number(f.get("pos_" + a)) - Number(f.get("pos_" + b)));
  for (const [k, v] of [["announcement", str(f, "announcement")], ["sections", sections.join(",")]])
    await q("insert into settings(key,value) values($1,$2) on conflict(key) do update set value=$2", [k, v]);
  done();
  return { ok: "Homepage updated" };
}

export async function manageRecord(f: FormData) {
  const admin = await requireAdmin();
  const id = Number(f.get("id")) || 0;
  if (f.get("type") === "user") {
    await q("update users set blocked=not blocked where id=$1 and id<>$2 and role='customer'", [id, admin.id]);
    await q("delete from sessions where user_id=$1 and user_id<>$2", [id, admin.id]);
  }
  if (f.get("type") === "ticket") await q("update tickets set status=case when status='open' then 'closed' else 'open' end where id=$1", [id]);
  if (f.get("type") === "review") await q("update reviews set hidden=not hidden where id=$1", [id]);
  done();
}
