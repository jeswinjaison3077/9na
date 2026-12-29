"use client";
const inr = (p: number) => "₹" + (p / 100).toLocaleString("en-IN");
export function Invoice({ o, items }: any) {
  const a = o.address;
  return (
    <section className="panel text-sm">
      <div className="flex justify-between"><h2>9NA order summary</h2><button className="link print:hidden" onClick={() => window.print()}>Print or save as PDF</button></div>
      <p>{o.number} · {new Date(o.created_at).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}</p>
      <p className="mt-2">{a.name}, {a.line1}, {a.city}, {a.state} {a.pincode} · {a.phone}</p>
      <table className="mt-3"><thead><tr><th>Item</th><th>Qty</th><th>Amount</th></tr></thead>
        <tbody>{items.map((i: any) => <tr key={i.id}><td>{i.name} {i.label}<br /><span className="text-mute">{i.sku}</span></td><td>{i.qty}</td><td>{inr(i.price * i.qty)}</td></tr>)}</tbody></table>
      <p className="mt-2 text-right">Subtotal {inr(o.subtotal)}<br />{o.discount > 0 && <>Discount −{inr(o.discount)}<br /></>}Delivery {inr(o.shipping)}<br /><b>Total {inr(o.total)}</b><br />Cash on Delivery · <span className="capitalize">{o.payment_status}</span></p>
    </section>
  );
}
