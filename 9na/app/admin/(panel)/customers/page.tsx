import { q } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { manageRecord } from "@/lib/admin";

const Toggle = ({ type, id, label }: { type: string; id: number; label: string }) => <form action={manageRecord}><input type="hidden" name="type" value={type} /><input type="hidden" name="id" value={id} /><button className="link">{label}</button></form>;

export default async function Customers() {
  await requireAdmin();
  const users = await q("select u.id,u.name,u.email,u.blocked,count(o.id)::int orders from users u left join orders o on o.user_id=u.id where u.role='customer' group by u.id order by u.id desc limit 200");
  const tickets = await q("select * from tickets order by status desc,id desc limit 100");
  const reviews = await q("select r.id,r.rating,r.body,r.hidden,p.name from reviews r join products p on p.id=r.product_id order by r.id desc limit 100");
  return (
    <div className="space-y-8">
      <section><h1>Customers</h1><div className="mt-3 overflow-x-auto bg-white"><table><tbody>{users.map((u) => <tr key={u.id}><td>{u.name}</td><td>{u.email}</td><td>{u.orders} orders</td><td><Toggle type="user" id={u.id} label={u.blocked ? "Unblock" : "Block"} /></td></tr>)}</tbody></table></div></section>
      <section><h2>Support tickets</h2>{tickets.map((t) => <div key={t.id} className="border-b border-line py-2 text-sm"><p><b>{t.subject}</b> · <a className="link" href={`mailto:${encodeURIComponent(t.email)}`}>{t.email}</a> · {t.status}</p><p>{t.message}</p><Toggle type="ticket" id={t.id} label={t.status === "open" ? "Close" : "Reopen"} /></div>)}</section>
      <section><h2>Reviews</h2>{reviews.map((r) => <div key={r.id} className="border-b border-line py-2 text-sm"><p><b>{r.name}</b> · {r.rating}★ {r.hidden && "(hidden)"}</p><p>{r.body}</p><Toggle type="review" id={r.id} label={r.hidden ? "Show" : "Hide"} /></div>)}</section>
    </div>
  );
}
