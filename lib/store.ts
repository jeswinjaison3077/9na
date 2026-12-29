import { q, Q } from "./db";

export const rupees = (p: number) => "₹" + (p / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 });
export const off = (price: number, mrp: number) => (mrp > price ? Math.round((1 - price / mrp) * 100) : 0);
export const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "item";
export const LIVE = "p.status='published' and (p.publish_at is null or p.publish_at<=now())";

export type Card = { id: number; name: string; slug: string; brand: string; price: number; mrp: number; stock: number; image_id: number | null; rating: number | null; reviews: number };

const CARD = `select p.id,p.name,p.slug,p.brand,v.price,v.mrp,v.stock,
  (select image_id from product_images i where i.product_id=p.id order by position limit 1) image_id,
  r.rating, coalesce(r.n,0)::int reviews
 from products p
 join lateral (select min(price) price, max(mrp) mrp, sum(stock)::int stock from variants where product_id=p.id and active) v on v.price is not null
 left join lateral (select avg(rating)::float rating, count(*)::int n from reviews where product_id=p.id and not hidden) r on true`;

export async function cards(where = "true", params: any[] = [], order = "p.created_at desc, p.id desc", limit = 8): Promise<Card[]> {
  return q(`${CARD} where ${LIVE} and (${where}) order by ${order} limit ${Math.floor(limit)}`, params);
}

export const SORTS: Record<string, [string, string]> = {
  new: ["Newest", "p.created_at desc"],
  popular: ["Popularity", "(select coalesce(sum(qty),0) from order_items o where o.product_id=p.id) desc, p.bestseller desc"],
  "price-asc": ["Price: low to high", "v.price asc"],
  "price-desc": ["Price: high to low", "v.price desc"],
  rating: ["Rating", "r.rating desc nulls last"],
  discount: ["Discount", "(1 - v.price::float/nullif(v.mrp,0)) desc"],
};

function distance(a: string, b: string) {
  const d = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = d[0]; d[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const t = d[j];
      d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = t;
    }
  }
  return d[b.length];
}

/** Typo-tolerant search, ranked. Scans the catalogue in memory: fine for a few thousand products. */
export async function searchIds(term: string): Promise<number[]> {
  const words = term.toLowerCase().split(/\s+/).filter(Boolean).slice(0, 6);
  if (!words.length) return [];
  const rows = await q(`select p.id,p.name,p.brand,p.tags,c.name category from products p left join categories c on c.id=p.category_id where ${LIVE}`);
  return rows.map((p: any) => {
    const fields: [string, number][] = [[p.name, 4], [p.brand, 3], [p.category ?? "", 2], [p.tags, 1]];
    let score = 0;
    for (const w of words) {
      let best = 0;
      for (const [text, weight] of fields) for (const t of String(text).toLowerCase().split(/[^a-z0-9]+/).filter(Boolean)) {
        const slack = w.length > 6 ? 2 : w.length > 3 || (w.length === 3 && t[0] === w[0]) ? 1 : 0;
        const s = t.startsWith(w) ? 1 : slack && (distance(w, t) <= slack || distance(w, t.slice(0, w.length)) <= 1) ? 0.5 : 0;
        best = Math.max(best, s * weight);
      }
      if (!best) return { id: p.id, score: 0 };
      score += best;
    }
    return { id: p.id, score };
  }).filter((x) => x.score).sort((a, b) => b.score - a.score).map((x) => x.id);
}

export type Line = { variant_id: number; product_id: number; qty: number; name: string; slug: string; sku: string; size: string; color: string; price: number; mrp: number; stock: number; image_id: number | null; available: boolean };

export async function cartLines(cart: string | null, db: Q = q): Promise<Line[]> {
  if (!cart) return [];
  return db(`select c.variant_id,v.product_id,c.qty,p.name,p.slug,v.sku,v.size,v.color,v.price,v.mrp,v.stock,
    coalesce(v.image_id,(select image_id from product_images i where i.product_id=p.id order by position limit 1)) image_id,
    (v.active and ${LIVE}) available
    from cart_items c join variants v on v.id=c.variant_id join products p on p.id=v.product_id where c.cart_id=$1 order by c.variant_id`, [cart]);
}

export const FREE_SHIPPING = 99900, SHIPPING = 4900, EXPRESS = 9900;

export async function totals(lines: Line[], code: string, userId: number | null, express = false, db: Q = q) {
  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const saved = lines.reduce((s, l) => s + (l.mrp - l.price) * l.qty, 0);
  let shipping = (subtotal >= FREE_SHIPPING ? 0 : SHIPPING) + (express ? EXPRESS : 0);
  let discount = 0, coupon: string | null = null, error = "";
  code = code.trim().toUpperCase();
  if (code) {
    const [c] = await db("select * from coupons where code=$1 and active and (expires_at is null or expires_at>now())", [code]);
    if (!c) error = "That code isn't valid or has expired.";
    else if (subtotal < c.min_total) error = `Add ${rupees(c.min_total - subtotal)} more to use ${code}.`;
    else if (c.first_order && !userId) error = "Log in to use this first-order code.";
    else if (c.first_order && (await db("select 1 from orders where user_id=$1 and status<>'cancelled' limit 1", [userId])).length) error = "That code is for first orders only.";
    else {
      coupon = code;
      if (c.kind === "percent") discount = Math.floor((subtotal * Math.min(c.value, 100)) / 100);
      if (c.kind === "flat") discount = Math.min(c.value, subtotal);
      if (c.kind === "shipping") shipping = express ? EXPRESS : 0;
    }
  }
  return { subtotal, saved, discount, shipping, total: subtotal - discount + shipping, coupon, error };
}

export const FLOW = ["placed", "confirmed", "processing", "shipped", "out_for_delivery", "delivered"];
/** Allowed status changes. Stock goes back only for orders that never left the warehouse, or returned goods. */
export const NEXT: Record<string, string[]> = {
  placed: ["confirmed", "cancelled"], confirmed: ["processing", "cancelled"], processing: ["shipped", "cancelled"],
  shipped: ["out_for_delivery"], out_for_delivery: ["delivered"], delivered: ["return_requested"],
  return_requested: ["refunded", "delivered"], cancelled: [], refunded: [],
};

export async function setOrderStatus(db: Q, orderId: number, to: string, note = "") {
  const [o] = await db("select status,payment_status from orders where id=$1 for update", [orderId]);
  if (!o || !NEXT[o.status]?.includes(to)) return false;
  await db(`update orders set status=$2, updated_at=now(), payment_status=case
     when $2='delivered' then 'paid' when $2='refunded' then 'refunded' else payment_status end where id=$1`, [orderId, to]);
  await db("insert into order_events(order_id,status,note) values($1,$2,$3)", [orderId, to, note]);
  if (to === "cancelled" || to === "refunded") {
    for (const i of await db("select variant_id,qty from order_items where order_id=$1 and variant_id is not null order by variant_id", [orderId])) {
      await db("update variants set stock=stock+$2 where id=$1", [i.variant_id, i.qty]);
      await db("insert into inventory_log(variant_id,change,reason) values($1,$2,$3)", [i.variant_id, i.qty, `order #${orderId} ${to}`]);
    }
  }
  return true;
}
