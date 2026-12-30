import Link from "next/link";
import { q } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { rupees } from "@/lib/store";
import { CountUp } from "@/components/fx";

export default async function Dashboard() {
  await requireAdmin();
  const [s] = await q(`select
    (select count(*) from products where status<>'archived')::int products,
    (select count(*) from products where status='published')::int live,
    (select count(*) from products p where status<>'archived' and not exists(select 1 from variants v where v.product_id=p.id and v.active and v.stock>0))::int out,
    (select count(*) from orders)::int orders,
    (select count(*) from orders where status in('placed','confirmed','processing'))::int pending,
    (select count(*) from users where role='customer')::int customers,
    (select coalesce(sum(total),0) from orders where payment_status='paid')::int revenue`);
  const recent = await q("select id,number,total,status from orders order by id desc limit 6");
  const low = await q("select p.id,p.name,v.sku,v.stock from variants v join products p on p.id=v.product_id where v.active and p.status<>'archived' and v.stock<=5 order by v.stock limit 10");
  const best = await q("select i.name,sum(i.qty)::int n from order_items i join orders o on o.id=i.order_id where o.status not in('cancelled','refunded') group by i.name order by n desc limit 5");
  const days = await q(`select to_char(d,'DD Mon') as day, coalesce(sum(o.total),0)::int v from generate_series((now() at time zone 'Asia/Kolkata')::date-6,(now() at time zone 'Asia/Kolkata')::date,'1 day') d
    left join orders o on (o.created_at at time zone 'Asia/Kolkata')::date=d::date and o.status not in('cancelled','refunded') group by d order by d`);
  const max = Math.max(1, ...days.map((d) => d.v));
  const stats = [["Products", s.products], ["Active", s.live], ["Out of stock", s.out], ["Orders", s.orders], ["Pending", s.pending], ["Customers", s.customers], ["Revenue collected", s.revenue / 100]];
  return (
    <div className="space-y-8">
      <h1>Dashboard</h1>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{stats.map(([l, v]) => <div key={l} className="panel"><p className="text-sm text-mute">{l}</p><p className="font-display text-2xl"><CountUp value={v as number} rupee={l === "Revenue collected"} /></p></div>)}</div>
      <section className="panel"><h2>Order value, last 7 days</h2><div className="mt-3 flex h-40 items-end gap-2">{days.map((d) => <div key={d.day} className="flex h-full flex-1 flex-col justify-end text-center text-xs"><span>{d.v ? rupees(d.v) : ""}</span><div className="bg-moss" style={{ height: `${(d.v / max) * 70}%` }} /><span className="text-mute">{d.day}</span></div>)}</div></section>
      <div className="grid gap-6 lg:grid-cols-3">
        <section><h2>Recent orders</h2>{recent.map((o) => <Link key={o.id} href={"/admin/orders/" + o.id} className="flex justify-between border-b border-line py-2 text-sm"><span>{o.number}</span><span className="capitalize">{o.status.replaceAll("_", " ")} · {rupees(o.total)}</span></Link>)}</section>
        <section><h2>Low stock</h2>{low.map((l) => <Link key={l.sku} href={"/admin/products/" + l.id} className="flex justify-between gap-2 border-b border-line py-2 text-sm"><span className="truncate">{l.name} ({l.sku})</span><b className={l.stock ? "" : "text-accent"}>{l.stock}</b></Link>)}</section>
        <section><h2>Best selling</h2>{best.map((b) => <p key={b.name} className="flex justify-between border-b border-line py-2 text-sm"><span>{b.name}</span><b>{b.n}</b></p>)}{!best.length && <p className="text-sm text-mute">No sales yet.</p>}</section>
      </div>
    </div>
  );
}
