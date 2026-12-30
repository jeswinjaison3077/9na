import Link from "next/link";
import { q } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { rupees } from "@/lib/store";
import { addressAction, logout, saveAddress } from "@/lib/actions";
import { AddressForm } from "@/components/address";
import { Icon, IconTile } from "@/components/icons";

export const metadata = { title: "Your account" };
export default async function Account() {
  const u = await requireUser();
  const orders = await q("select number,status,total,created_at from orders where user_id=$1 order by id desc", [u.id]);
  const addresses = await q("select * from addresses where user_id=$1 order by is_default desc,id", [u.id]);
  return (
    <div className="grid gap-10 md:grid-cols-2">
      <section><h1>Your orders</h1>
        {!orders.length && <p className="mt-2 text-mute">No orders yet.</p>}
        <div className="group-list mt-3">{orders.map((o, i) => <Link key={o.number} href={"/orders/" + o.number} className="row"><IconTile name="box" i={i} /><span className="flex-1"><b>{o.number}</b><br /><span className="text-mute">{new Date(o.created_at).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}</span></span><span className="text-right">{rupees(o.total)}<br /><span className="capitalize text-moss">{o.status.replaceAll("_", " ")}</span></span><Icon name="chevron" className="size-4 text-black/25" /></Link>)}</div>
      </section>
      <section><h2>{u.name}</h2><p className="text-sm text-mute">{u.email}</p>
        <form action={logout}><button className="link text-sm">Log out</button></form>
        <h2 className="mt-6">Addresses</h2>
        {addresses.map((a) => <div key={a.id} className="border-b border-line py-2 text-sm">{a.name}, {a.line1}, {a.city} {a.pincode} {a.is_default && <b>(default)</b>}
          <form action={addressAction} className="flex gap-3"><input type="hidden" name="id" value={a.id} />{!a.is_default && <button className="link" name="do" value="default">Make default</button>}<button className="link" name="do" value="delete">Delete</button></form></div>)}
        <AddressForm action={saveAddress} />
      </section>
    </div>
  );
}
