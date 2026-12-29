"use client";
export function BulkTable({ action, children }: { action: (f: FormData) => Promise<void>; children: React.ReactNode }) {
  return (
    <form action={action} onSubmit={(e) => {
      const n = e.currentTarget.querySelectorAll("input[name=ids]:checked").length;
      if (!n || !window.confirm(`Apply to ${n} product(s)?`)) e.preventDefault();
    }}>
      <div className="mb-2 flex flex-wrap gap-2">
        <select name="op" aria-label="Bulk action" className="!w-auto"><option value="publish">Publish</option><option value="unpublish">Unpublish</option><option value="price">Change price by %</option><option value="stock">Set stock to</option><option value="delete">Delete</option></select>
        <input name="value" type="number" step="any" placeholder="Value" aria-label="Bulk value" className="!w-28" />
        <button className="btn">Apply to selected</button>
      </div>
      <div className="overflow-x-auto bg-white"><table><thead><tr>
        <th><input type="checkbox" aria-label="Select all" onChange={(e) => e.currentTarget.form!.querySelectorAll<HTMLInputElement>("input[name=ids]").forEach((c) => (c.checked = e.target.checked))} /></th>
        <th></th><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th>Updated</th></tr></thead><tbody>{children}</tbody></table></div>
    </form>
  );
}
