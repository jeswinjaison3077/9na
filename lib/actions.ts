"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { randomBytes } from "crypto";
import { z } from "zod";
import { q, tx } from "./db";
import { checkPassword, hashPassword } from "./password";
import { cartId, currentUser, endSession, ensureCartId, requireUser, startSession } from "./auth";
import { cartLines, setOrderStatus, totals } from "./store";

export type State = { error?: string; ok?: string; at?: number };
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const safeNext = (n: string) => (/^\/(?![\/\\])/.test(n) ? n : "/account");

// Per-process login throttle. Use a shared store (e.g. Redis) when running several instances.
const g = globalThis as any;
const tries: Map<string, { n: number; until: number }> = (g.__tries ??= new Map());
function throttled(key: string) {
  const t = tries.get(key);
  if (!t || t.until < Date.now()) { tries.set(key, { n: 1, until: Date.now() + 15 * 60_000 }); return false; }
  return ++t.n > 8;
}

export async function register(_: State, f: FormData): Promise<State> {
  const r = z.object({ name: z.string().min(2).max(80), email: z.string().email().max(200), password: z.string().min(8).max(200) })
    .safeParse({ name: str(f, "name"), email: str(f, "email").toLowerCase(), password: String(f.get("password") ?? "") });
  if (!r.success) return { error: "Enter your name, a valid email and a password of at least 8 characters." };
  const [u] = await q("insert into users(name,email,password_hash) values($1,$2,$3) on conflict(email) do nothing returning id",
    [r.data.name, r.data.email, hashPassword(r.data.password)]);
  if (!u) return { error: "An account with that email already exists. Log in instead." };
  await startSession(u.id);
  redirect(safeNext(str(f, "next")));
}

export async function login(_: State, f: FormData): Promise<State> {
  const email = str(f, "email").toLowerCase(), admin = str(f, "admin") === "1";
  if (throttled(email)) return { error: "Too many attempts. Try again in 15 minutes." };
  const [u] = await q("select id,password_hash,role,blocked from users where email=$1", [email]);
  if (!u || u.blocked || !checkPassword(String(f.get("password") ?? ""), u.password_hash) || (admin && u.role !== "admin"))
    return { error: "Email or password is incorrect." };
  tries.delete(email);
  await startSession(u.id, u.role === "admin");
  redirect(admin ? "/admin" : safeNext(str(f, "next")));
}

export async function logout() { await endSession(); redirect("/"); }

export async function addToCart(_: State, f: FormData): Promise<State> {
  const variant = Number(f.get("variant")), qty = Math.min(10, Math.max(1, Number(f.get("qty")) || 1));
  const [v] = await q("select v.stock from variants v join products p on p.id=v.product_id where v.id=$1 and v.active and p.status='published' and (p.publish_at is null or p.publish_at<=now())", [variant || 0]);
  if (!v || v.stock < 1) return { error: "That option is out of stock." };
  const cart = await ensureCartId();
  await q(`insert into cart_items(cart_id,variant_id,qty) values($1,$2,$3)
    on conflict(cart_id,variant_id) do update set qty=least(10,$4,cart_items.qty+excluded.qty), updated_at=now()`,
    [cart, variant, Math.min(qty, v.stock), v.stock]);
  revalidatePath("/", "layout");
  if (f.get("buy")) redirect("/checkout");
  return { ok: "Added to cart", at: Date.now() };
}

export async function updateCart(f: FormData) {
  const cart = await cartId();
  if (!cart) return;
  const variant = Number(f.get("variant")) || 0, qty = Number(f.get("qty")) || 0;
  if (qty < 1) await q("delete from cart_items where cart_id=$1 and variant_id=$2", [cart, variant]);
  else await q("update cart_items set qty=least(10,$3, greatest(1,(select stock from variants where id=$2))) where cart_id=$1 and variant_id=$2", [cart, variant, qty]);
  revalidatePath("/", "layout");
}

export async function toggleWishlist(f: FormData) {
  const u = await requireUser("/wishlist");
  const id = Number(f.get("product")) || 0;
  const removed = await q("delete from wishlist where user_id=$1 and product_id=$2 returning 1", [u.id, id]);
  if (!removed.length) await q("insert into wishlist(user_id,product_id) select $1,id from products where id=$2", [u.id, id]);
  revalidatePath("/", "layout");
}

export async function saveAddress(_: State, f: FormData): Promise<State> {
  const u = await requireUser("/account");
  const r = z.object({
    name: z.string().min(2).max(80), phone: z.string().regex(/^[6-9]\d{9}$/), line1: z.string().min(5).max(200),
    city: z.string().min(2).max(80), state: z.string().min(2).max(80), pincode: z.string().regex(/^[1-9]\d{5}$/),
  }).safeParse(Object.fromEntries(["name", "phone", "line1", "city", "state", "pincode"].map((k) => [k, str(f, k)])));
  if (!r.success) return { error: "Check the address: a 10-digit mobile number and 6-digit PIN code are required." };
  const d = r.data;
  const [has] = await q("select 1 from addresses where user_id=$1", [u.id]);
  await q("insert into addresses(user_id,name,phone,line1,city,state,pincode,is_default) values($1,$2,$3,$4,$5,$6,$7,$8)",
    [u.id, d.name, d.phone, d.line1, d.city, d.state, d.pincode, !has]);
  revalidatePath("/", "layout");
  return { ok: "Address saved" };
}

export async function addressAction(f: FormData) {
  const u = await requireUser();
  const id = Number(f.get("id")) || 0;
  if (f.get("do") === "delete") await q("delete from addresses where id=$1 and user_id=$2", [id, u.id]);
  else await q("update addresses set is_default=(id=$1) where user_id=$2", [id, u.id]);
  revalidatePath("/account");
}

export async function placeOrder(_: State, f: FormData): Promise<State> {
  const u = await requireUser("/checkout");
  const idem = str(f, "idem"), express = str(f, "delivery") === "express";
  if (str(f, "payment") !== "cod") return { error: "Only Cash on Delivery is enabled right now." };
  if (!idem) return { error: "Reload the page and try again." };
  const [a] = await q("select name,phone,line1,city,state,pincode from addresses where id=$1 and user_id=$2", [Number(f.get("address")) || 0, u.id]);
  if (!a) return { error: "Choose a delivery address." };
  let number = "";
  try {
    number = await tx(async (db) => {
      // one checkout at a time per customer, so double clicks and first-order codes can't race
      await db("select id from users where id=$1 for update", [u.id]);
      const [dup] = await db("select number from orders where idem_key=$1 and user_id=$2", [idem, u.id]);
      if (dup) return dup.number as string;
      const lines = await cartLines("u" + u.id, db);
      if (!lines.length) throw new Error("Your cart is empty.");
      const t = await totals(lines, str(f, "coupon"), u.id, express, db);
      if (t.error) throw new Error(t.error);
      if (Number(f.get("expected")) !== t.total) throw new Error("Prices changed while you were checking out. Review the new total.");
      const num = "9NA-" + randomBytes(5).toString("hex").toUpperCase();
      const [o] = await db(`insert into orders(number,user_id,idem_key,payment_method,subtotal,discount,shipping,total,coupon,address)
        values($1,$2,$3,'cod',$4,$5,$6,$7,$8,$9) returning id`, [num, u.id, idem, t.subtotal, t.discount, t.shipping, t.total, t.coupon, JSON.stringify(a)]);
      for (const l of lines) {
        const took = l.available && (await db("update variants set stock=stock-$2 where id=$1 and stock>=$2 returning id", [l.variant_id, l.qty])).length;
        if (!took) throw new Error(`${l.name} no longer has enough stock.`);
        await db("insert into order_items(order_id,product_id,variant_id,name,label,sku,price,qty) values($1,$2,$3,$4,$5,$6,$7,$8)",
          [o.id, l.product_id, l.variant_id, l.name, [l.size, l.color].filter(Boolean).join(" / "), l.sku, l.price, l.qty]);
        await db("insert into inventory_log(variant_id,change,reason) values($1,$2,$3)", [l.variant_id, -l.qty, "order " + num]);
      }
      await db("insert into order_events(order_id,status) values($1,'placed')", [o.id]);
      await db("delete from cart_items where cart_id=$1", ["u" + u.id]);
      return num;
    });
  } catch (e: any) { return { error: e.message }; }
  revalidatePath("/", "layout");
  redirect(`/orders/${number}?placed=1`);
}

export async function customerOrderAction(f: FormData) {
  const u = await requireUser();
  const to = f.get("do") === "return" ? "return_requested" : "cancelled";
  await tx(async (db) => {
    const [o] = await db(`select id,status,
      (select bool_and(coalesce(p.returnable,true)) from order_items i left join products p on p.id=i.product_id where i.order_id=orders.id) returnable
      from orders where number=$1 and user_id=$2 for update`, [str(f, "number"), u.id]);
    if (o && (to === "cancelled" || o.returnable)) await setOrderStatus(db, o.id, to, "Requested by customer");
  });
  revalidatePath("/", "layout");
}

export async function addReview(_: State, f: FormData): Promise<State> {
  const u = await requireUser();
  const product = Number(f.get("product")) || 0, rating = Number(f.get("rating")), body = str(f, "body");
  if (!(rating >= 1 && rating <= 5 && Number.isInteger(rating)) || body.length < 5 || body.length > 2000) return { error: "Pick a rating and write a few words." };
  const [bought] = await q("select 1 from order_items i join orders o on o.id=i.order_id where o.user_id=$1 and i.product_id=$2 and o.status='delivered'", [u.id, product]);
  if (!bought) return { error: "You can review a product after it has been delivered to you." };
  await q("insert into reviews(product_id,user_id,rating,body) values($1,$2,$3,$4) on conflict(product_id,user_id) do update set rating=$3,body=$4", [product, u.id, rating, body]);
  revalidatePath("/", "layout");
  return { ok: "Thanks for your review" };
}

export async function contact(_: State, f: FormData): Promise<State> {
  const email = str(f, "email"), subject = str(f, "subject"), message = str(f, "message");
  if (!z.string().email().safeParse(email).success || !subject || message.length < 10 || message.length > 3000) return { error: "Add your email, a subject and a message." };
  if (throttled("contact:" + email)) return { error: "Too many messages. Try again later." };
  await q("insert into tickets(email,subject,message) values($1,$2,$3)", [email, subject.slice(0, 200), message]);
  return { ok: "Message received." };
}

export async function subscribe(_: State, f: FormData): Promise<State> {
  const email = str(f, "email").toLowerCase();
  if (!z.string().email().max(200).safeParse(email).success) return { error: "Enter a valid email." };
  await q("insert into subscribers(email) values($1) on conflict do nothing", [email]);
  return { ok: "You're on the list." };
}
