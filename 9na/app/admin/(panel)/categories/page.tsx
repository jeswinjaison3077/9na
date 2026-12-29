import { q } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { saveCategory } from "@/lib/admin";
import { ActionForm } from "@/components/ui";

export default async function Categories() {
  await requireAdmin();
  const cats = await q("select * from categories order by coalesce(parent_id,id), parent_id nulls first, position");
  const tops = cats.filter((c) => !c.parent_id);
  return (
    <div className="max-w-4xl space-y-3"><h1>Categories</h1>
      {[{ id: 0, name: "", position: 0, description: "" } as any, ...cats].map((c) => (
        <details key={c.id} className={"panel " + (c.parent_id ? "ml-6" : "")} open={!c.id}>
          <summary className="cursor-pointer font-medium">{c.id ? c.name : "New category"}</summary>
          <ActionForm action={saveCategory} className="mt-3 grid gap-3 sm:grid-cols-2">
            <input type="hidden" name="id" value={c.id} />
            <label><span>Name</span><input name="name" defaultValue={c.name} /></label>
            <label><span>Parent</span><select name="parent" defaultValue={c.parent_id ?? ""}><option value="">None (top level)</option>{tops.filter((t) => t.id !== c.id).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
            <label><span>Description</span><input name="description" defaultValue={c.description} /></label>
            <label><span>Order</span><input name="position" type="number" defaultValue={c.position} /></label>
            <label><span>Image</span><input name="image" type="file" accept="image/jpeg,image/png,image/webp" /></label>
            <div className="flex items-end gap-2"><button className="btn">Save</button>{c.id > 0 && <button className="btn-line" name="op" value="delete">Delete</button>}</div>
          </ActionForm>
        </details>
      ))}
    </div>
  );
}
