import Link from "next/link";
import { notFound } from "next/navigation";
import { q } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { FLOW, NEXT } from "@/lib/store";
import { customerOrderAction } from "@/lib/actions";
import { Invoice } from "@/components/invoice";
import { ConfirmButton } from "@/components/ui";

export const metadata = { title: "Order" };
export default async function Order({ params, searchParams }: any) {
  const u = await requireUser();
  const number = (await params).number;
  const [o] = await q("select * from orders where number=$1 and (user_id=$2 or $3)", [number, u.id, u.role === "admin"]);
  if (!o) notFound();
  const items = await q("select i.*,p.slug,coalesce(p.returnable,true) returnable from order_items i left join products p on p.id=i.product_id where order_id=$1 order by i.id", [o.id]);
  const events = await q("select status,note,created_at from order_events where order_id=$1 order by id", [o.id]);
  const steps = FLOW.includes(o.status) ? FLOW : [...new Set(events.map((e) => e.status))];
  const at = (s: string) => events.filter((e) => e.status === s).at(-1);
  const mine = o.user_id === u.id;
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {(await searchParams).placed && <p className="bg-moss p-3 text-white print:hidden">Order placed. Pay in cash when it arrives.</p>}
      <div className="print:hidden"><h1>Order {o.number}</h1>
        <p className="text-sm text-mute">Estimated delivery {new Date(+new Date(o.created_at) + 6 * 86400_000).toLocaleDateString("en-IN", { day: "numeric", month: "long", timeZone: "Asia/Kolkata" })}{o.tracking && ` · Tracking: ${o.tracking}`}</p></div>
      <ol className="print:hidden">{steps.map((s: string) => <li key={s} className={"border-l-2 py-2 pl-4 " + (at(s) ? "border-moss" : "border-line text-mute")}><span className="capitalize">{s.replaceAll("_", " ")}</span>{at(s) && <span className="ml-2 text-xs text-mute">{new Date(at(s).created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} {at(s).note}</span>}</li>)}</ol>
      <Invoice o={o} items={items} />
      <div className="flex flex-wrap gap-3 print:hidden">
        {mine && NEXT[o.status].includes("cancelled") && <form action={customerOrderAction}><input type="hidden" name="number" value={o.number} /><ConfirmButton message="Cancel this order?" className="btn-line">Cancel order</ConfirmButton></form>}
        {mine && o.status === "delivered" && items.every((i) => i.returnable) && <form action={customerOrderAction}><input type="hidden" name="number" value={o.number} /><input type="hidden" name="do" value="return" /><ConfirmButton message="Request a return?" className="btn-line">Request return</ConfirmButton></form>}
        <Link href="/help" className="link self-center">Need help?</Link>
      </div>
    </div>
  );
}
