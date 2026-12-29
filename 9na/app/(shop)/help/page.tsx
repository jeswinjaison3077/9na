import { contact } from "@/lib/actions";
import { ActionForm } from "@/components/ui";
export const metadata = { title: "Help" };
export default function Help() {
  const faq = [["How do I pay?", "Cash on Delivery at present."], ["Can I cancel?", "Yes, from the order page until it ships."], ["How do returns work?", "After delivery, open the order and choose Request return. Some items can't be returned."], ["How are refunds paid?", "Our team contacts you once the return is approved."]];
  return (
    <div className="grid gap-10 md:grid-cols-2">
      <section><h1>Help</h1>{faq.map(([a, b]) => <details key={a} className="border-b border-line py-3"><summary className="cursor-pointer font-medium">{a}</summary><p className="pt-1 text-sm">{b}</p></details>)}</section>
      <ActionForm action={contact} className="space-y-3"><h2>Contact us</h2>
        <label className="block"><span>Email</span><input name="email" type="email" required /></label>
        <label className="block"><span>Subject (include your order number)</span><input name="subject" required /></label>
        <label className="block"><span>Message</span><textarea name="message" rows={5} required /></label>
        <button className="btn">Send</button>
      </ActionForm>
    </div>
  );
}
