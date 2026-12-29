import { q } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { rupees } from "@/lib/store";
import { saveCoupon } from "@/lib/admin";
import { ActionForm } from "@/components/ui";

export default async function Promotions() {
  await requireAdmin();
  const coupons = await q("select * from coupons order by code");
  return (
    <div className="max-w-3xl space-y-6"><h1>Coupons</h1>
      <ActionForm action={saveCoupon} className="panel grid gap-3 sm:grid-cols-3">
        <label><span>Code</span><input name="code" required /></label>
        <label><span>Type</span><select name="kind"><option value="percent">Percent off</option><option value="flat">₹ off</option><option value="shipping">Free delivery</option></select></label>
        <label><span>Value</span><input name="value" type="number" min="0" defaultValue="10" /></label>
        <label><span>Minimum order ₹</span><input name="min" type="number" min="0" defaultValue="0" /></label>
        <label><span>Expires</span><input name="expires" type="date" /></label>
        <label className="flex items-end gap-2 pb-2 text-sm"><input type="checkbox" name="first" />First order only</label>
        <button className="btn">Save coupon</button>
      </ActionForm>
      {coupons.map((c) => <ActionForm key={c.code} action={saveCoupon} className="flex flex-wrap items-center gap-3 border-b border-line text-sm"><input type="hidden" name="code" value={c.code} /><b>{c.code}</b><span>{c.kind === "percent" ? c.value + "% off" : c.kind === "flat" ? rupees(c.value) + " off" : "Free delivery"} · min {rupees(c.min_total)}{c.first_order && " · first order"}</span><button className="link" name="op" value="toggle">{c.active ? "Deactivate" : "Activate"}</button></ActionForm>)}
    </div>
  );
}
