import { notFound } from "next/navigation";
import { q } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { NEXT } from "@/lib/store";
import { orderStatus } from "@/lib/admin";
import { Invoice } from "@/components/invoice";

export default async function AdminOrder({ params }: any) {
  await requireAdmin();
  const [o] = await q("select * from orders where id=$1", [Number((await params).id) || 0]);
  if (!o) notFound();
  const items = await q("select * from order_items where order_id=$1 order by id", [o.id]);
  return (
    <div className="max-w-3xl space-y-4"><h1>{o.number}</h1><p className="capitalize">Status: <b>{o.status.replaceAll("_", " ")}</b></p>
      <form action={orderStatus} className="panel grid gap-3 sm:grid-cols-2 print:hidden" key={o.status + o.tracking}>
        <input type="hidden" name="id" value={o.id} />
        <label><span>Move to</span><select name="status"><option value="">No change</option>{NEXT[o.status].map((s) => <option key={s} value={s}>{s.replaceAll("_", " ")}</option>)}</select></label>
        <label><span>Tracking / courier reference</span><input name="tracking" defaultValue={o.tracking} /></label>
        <label><span>Note shown to customer</span><input name="note" /></label>
        <button className="btn self-end">Update order</button>
        {o.status === "return_requested" && <p className="text-sm text-mute sm:col-span-2">"Refunded" restocks the items. Pay the customer yourself first: no money is moved by this button. "Delivered" rejects the return.</p>}
      </form>
      <Invoice o={o} items={items} />
    </div>
  );
}
