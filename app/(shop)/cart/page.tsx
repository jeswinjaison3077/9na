import Link from "next/link";
import { cartId, currentUser } from "@/lib/auth";
import { cartLines, FREE_SHIPPING, rupees, totals } from "@/lib/store";
import { updateCart } from "@/lib/actions";
import { Photo } from "@/components/product";
import { Art } from "@/components/art";

export const metadata = { title: "Cart" };
export default async function Cart() {
  const lines = await cartLines(await cartId());
  if (!lines.length) return <div className="py-12 text-center"><Art name="shopping bag" className="float mx-auto mb-4 !w-40 rounded-full" /><h1>Your cart is empty</h1><Link href="/shop" className="btn mt-4">Start shopping</Link></div>;
  const t = await totals(lines, "", (await currentUser())?.id ?? null);
  const blocked = lines.some((l) => !l.available || l.stock < l.qty);
  return (
    <div className="grid gap-8 md:grid-cols-[1fr_320px]">
      <div><h1 className="mb-4">Cart</h1>
        {lines.map((l) => (
          <div key={l.variant_id} className="grid grid-cols-[80px_1fr] gap-4 border-b border-line py-4">
            <Photo id={l.image_id} name={l.name} />
            <div className="text-sm">
              <Link href={"/p/" + l.slug} className="font-medium">{l.name}</Link>
              <p className="text-mute">{[l.size, l.color].filter(Boolean).join(" / ")}</p>
              <p><b>{rupees(l.price)}</b> {l.mrp > l.price && <s className="text-mute">{rupees(l.mrp)}</s>}</p>
              {!l.available ? <p className="text-accent">No longer available. Remove it to check out.</p> : l.stock < l.qty && <p className="text-accent">Only {l.stock} in stock.</p>}
              <div className="mt-2 flex items-center gap-1">
                {[[l.qty - 1, "−", "Decrease quantity"], [null, String(l.qty), ""], [l.qty + 1, "+", "Increase quantity"], [0, "Remove", "Remove item"]].map(([qty, label, aria]) => qty === null
                  ? <span key="n" className="w-8 text-center">{label}</span>
                  : <form key={aria} action={updateCart}><input type="hidden" name="variant" value={l.variant_id} /><input type="hidden" name="qty" value={qty} /><button aria-label={String(aria)} className={label === "Remove" ? "link ml-3" : "size-8 border border-line bg-white"}>{label}</button></form>)}
              </div>
            </div>
          </div>
        ))}
      </div>
      <aside className="panel h-fit text-sm">
        <Summary t={t} />
        <div className="mt-3"><progress aria-label="Progress to free delivery" max={FREE_SHIPPING} value={Math.min(t.subtotal, FREE_SHIPPING)} className="h-2 w-full accent-moss" />
          <p className="text-mute">{t.subtotal < FREE_SHIPPING ? `Add ${rupees(FREE_SHIPPING - t.subtotal)} more for free delivery.` : "You have free delivery."}</p></div>
        {blocked ? <p className="mt-4 text-accent">Update the items marked above to continue.</p> : <Link href="/checkout" className="btn-accent mt-4 w-full">Checkout</Link>}
        <Link href="/shop" className="link mt-3 block text-center">Continue shopping</Link>
      </aside>
    </div>
  );
}
function Summary({ t }: { t: any }) {
  return <dl className="space-y-1">
    <div className="flex justify-between"><dt>Subtotal</dt><dd>{rupees(t.subtotal)}</dd></div>
    {t.saved > 0 && <div className="flex justify-between text-moss"><dt>You save on list price</dt><dd>{rupees(t.saved)}</dd></div>}
    <div className="flex justify-between"><dt>Delivery</dt><dd>{t.shipping ? rupees(t.shipping) : "Free"}</dd></div>
    <div className="flex justify-between border-t border-line pt-2 text-base font-semibold"><dt>Total</dt><dd>{rupees(t.total)}</dd></div>
  </dl>;
}
