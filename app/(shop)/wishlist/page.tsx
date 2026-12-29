import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { cards } from "@/lib/store";
import { toggleWishlist } from "@/lib/actions";
import { ProductCard } from "@/components/product";

export const metadata = { title: "Wishlist" };
export default async function Wishlist() {
  const u = await requireUser("/wishlist");
  const items = await cards("p.id in (select product_id from wishlist where user_id=$1)", [u.id], undefined, 200);
  return (
    <><h1 className="mb-4">Wishlist</h1>
      {!items.length ? <p>Nothing saved yet. <Link className="link" href="/shop">Browse products</Link></p> :
        <div className="grid-products">{items.map((p) => <div key={p.id}><ProductCard p={p} /><div className="mt-2 flex gap-3 text-sm"><Link href={"/p/" + p.slug} className="link">Choose and add to cart</Link><form action={toggleWishlist}><input type="hidden" name="product" value={p.id} /><button className="link">Remove</button></form></div></div>)}</div>}
    </>
  );
}
