import { redirect } from "next/navigation";
import { randomUUID } from "crypto";
import { q } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { cartLines, totals } from "@/lib/store";
import { saveAddress } from "@/lib/actions";
import { AddressForm } from "@/components/address";
import { Checkout } from "@/components/checkout";

export const metadata = { title: "Checkout" };
export default async function Page({ searchParams }: any) {
  const u = await requireUser("/checkout");
  const sp = await searchParams;
  const lines = await cartLines("u" + u.id);
  if (!lines.length) redirect("/cart");
  const addresses = await q("select * from addresses where user_id=$1 order by is_default desc,id", [u.id]);
  const express = sp.delivery === "express", code = String(sp.coupon ?? "");
  const t = await totals(lines, code, u.id, express);
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1>Checkout</h1>
      <details className="panel" open={!addresses.length}><summary className="cursor-pointer font-medium">Add a new address</summary><AddressForm action={saveAddress} /></details>
      <Checkout key={code + express} idem={randomUUID()} addresses={addresses} lines={lines} t={t} code={code} express={express} />
    </div>
  );
}
