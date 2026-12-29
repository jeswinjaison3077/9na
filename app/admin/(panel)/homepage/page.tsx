import { q } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { saveBanner, saveHome } from "@/lib/admin";
import { ActionForm } from "@/components/ui";

export default async function Homepage() {
  await requireAdmin();
  const banners = await q("select * from banners order by position,id");
  const settings = Object.fromEntries((await q("select key,value from settings")).map((r) => [r.key, r.value]));
  const on = settings.sections.split(",");
  return (
    <div className="max-w-3xl space-y-6"><h1>Homepage</h1>
      <ActionForm action={saveHome} className="panel space-y-3">
        <label className="block"><span>Announcement bar</span><input name="announcement" defaultValue={settings.announcement} /></label>
        <h2>Sections (lower number shows first)</h2>
        {[["featured", "Featured products"], ["categories", "Categories"], ["bestsellers", "Best sellers"], ["new", "New arrivals"], ["deals", "Best discounts"]].map(([k, l], i) => (
          <div key={k} className="flex items-center gap-3 text-sm"><input type="checkbox" name={"on_" + k} defaultChecked={on.includes(k)} aria-label={"Show " + l} /><input name={"pos_" + k} type="number" className="!w-20" defaultValue={on.includes(k) ? on.indexOf(k) + 1 : i + 6} aria-label={l + " order"} />{l}</div>
        ))}
        <button className="btn">Save</button>
      </ActionForm>
      <h2>Banners</h2>
      {[{ id: 0, title: "", subtitle: "", link: "/shop", position: 0, active: true } as any, ...banners].map((b) => (
        <ActionForm key={b.id} action={saveBanner} className="panel grid gap-3 sm:grid-cols-2">
          <input type="hidden" name="id" value={b.id} />
          <label><span>{b.id ? "Title" : "New banner title"}</span><input name="title" defaultValue={b.title} /></label>
          <label><span>Subtitle</span><input name="subtitle" defaultValue={b.subtitle} /></label>
          <label><span>Link</span><input name="link" defaultValue={b.link} /></label>
          <label><span>Order</span><input name="position" type="number" defaultValue={b.position} /></label>
          <label><span>Image (wide, 1600px+)</span><input name="image" type="file" accept="image/jpeg,image/png,image/webp" /></label>
          <label className="flex gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={b.active} />Active</label>
          <div className="flex gap-2"><button className="btn">Save</button>{b.id > 0 && <button className="btn-line" name="op" value="delete">Delete</button>}</div>
        </ActionForm>
      ))}
    </div>
  );
}
