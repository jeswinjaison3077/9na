"use client";
import Link from "next/link";
import { placeOrder } from "@/lib/actions";
import { ActionForm } from "./ui";

const inr = (p: number) => "₹" + (p / 100).toLocaleString("en-IN");

export function Checkout({ idem, addresses, lines, t, code, express }: any) {
  return (
    <>
      <form action="/checkout" className="panel space-y-3">
        <h2>Delivery method and coupon</h2>
        <label className="flex gap-2 text-sm"><input type="radio" name="delivery" value="standard" defaultChecked={!express} />Standard (free above ₹999, otherwise ₹49)</label>
        <label className="flex gap-2 text-sm"><input type="radio" name="delivery" value="express" defaultChecked={express} />Express (₹99 extra)</label>
        <div className="flex gap-2"><input name="coupon" defaultValue={code} placeholder="Coupon code" aria-label="Coupon code" /><button className="btn-line">Apply</button></div>
        {t.error && <p className="text-sm text-accent">{t.error}</p>}{t.coupon && <p className="text-sm text-moss">{t.coupon} applied</p>}
      </form>
      <ActionForm action={placeOrder} className="space-y-6">
        <input type="hidden" name="idem" value={idem} /><input type="hidden" name="coupon" value={t.coupon ?? ""} />
        <input type="hidden" name="delivery" value={express ? "express" : "standard"} /><input type="hidden" name="expected" value={t.total} />
        <fieldset className="panel mb-6"><legend className="sr-only">Address</legend><h2 className="mb-2">Deliver to</h2>
          {addresses.length ? addresses.map((a: any, i: number) => <label key={a.id} className="flex gap-3 py-2 text-sm"><input type="radio" name="address" value={a.id} defaultChecked={i === 0} /><span className="!m-0 !text-ink"><b>{a.name}</b>, {a.line1}, {a.city}, {a.state} {a.pincode} · {a.phone}</span></label>) : <p className="text-sm text-mute">Add an address above.</p>}
        </fieldset>
        <section className="panel mb-6 text-sm"><h2 className="mb-2">Review order</h2>
          {lines.map((l: any) => <p key={l.variant_id} className="flex justify-between gap-3"><span>{l.name} {[l.size, l.color].filter(Boolean).join(" / ")} × {l.qty}</span><span>{inr(l.price * l.qty)}</span></p>)}
          <Link href="/cart" className="link">Edit cart</Link>
          <p className="mt-3 flex justify-between border-t border-line pt-2"><span>Delivery</span><span>{t.shipping ? inr(t.shipping) : "Free"}</span></p>
          {t.discount > 0 && <p className="flex justify-between text-moss"><span>Coupon</span><span>−{inr(t.discount)}</span></p>}
          <p className="flex justify-between text-base font-semibold"><span>Total</span><span>{inr(t.total)}</span></p>
        </section>
        <fieldset className="panel mb-4 text-sm"><legend className="sr-only">Payment</legend><h2 className="mb-2">Payment</h2>
          <label className="flex gap-2"><input type="radio" name="payment" value="cod" defaultChecked />Cash on Delivery</label>
          <p className="mt-1 text-mute">UPI, cards, net banking and wallets aren't switched on yet.</p>
        </fieldset>
        <button className="btn-accent w-full" disabled={!addresses.length || !!t.error}>Place order · {inr(t.total)}</button>
      </ActionForm>
    </>
  );
}
