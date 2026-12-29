import Link from "next/link";
import { q } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { rupees } from "@/lib/store";

export default async function Orders({ searchParams }: any) {
  await requireAdmin();
  const term = String((await searchParams).q ?? "");
  const rows = await q(`select o.id,o.number,o.total,o.status,o.payment_status,o.created_at,u.name,u.email from orders o join users u on u.id=o.user_id
    where $1='' or strpos(lower(o.number||' '||u.name||' '||u.email),lower($1))>0 order by o.id desc limit 200`, [term]);
  return (
    <div className="space-y-4"><h1>Orders</h1>
      <form className="flex max-w-md gap-2"><input name="q" defaultValue={term} placeholder="Order ID, name or email" aria-label="Search orders" /><button className="btn">Search</button></form>
      <div className="overflow-x-auto bg-white"><table><thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th><th>Payment</th><th>Date</th></tr></thead>
        <tbody>{rows.map((o) => <tr key={o.id}><td><Link className="link" href={"/admin/orders/" + o.id}>{o.number}</Link></td><td>{o.name}<br /><span className="text-mute">{o.email}</span></td><td>{rupees(o.total)}</td><td className="capitalize">{o.status.replaceAll("_", " ")}</td><td className="capitalize">{o.payment_status}</td><td>{new Date(o.created_at).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}</td></tr>)}</tbody></table></div>
    </div>
  );
}
