import { ActionForm } from "./ui";
export function AddressForm({ action }: { action: any }) {
  const fields = [["name", "Full name", "name"], ["phone", "Mobile number", "tel-national"], ["line1", "House, street, area", "street-address"], ["city", "City", "address-level2"], ["state", "State", "address-level1"], ["pincode", "PIN code", "postal-code"]];
  return (
    <ActionForm action={action} className="mt-3">
      <div className="grid gap-3 sm:grid-cols-2">{fields.map(([n, l, a]) => <label key={n}><span>{l}</span><input name={n} autoComplete={a} required /></label>)}</div>
      <button className="btn mt-3">Save address</button>
    </ActionForm>
  );
}
