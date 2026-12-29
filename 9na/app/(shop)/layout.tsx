import Link from "next/link";
import { q } from "@/lib/db";
import { cartId, currentUser } from "@/lib/auth";
import { logout, subscribe } from "@/lib/actions";
import { ActionForm, SearchBox } from "@/components/ui";
import { Logo } from "@/components/logo";

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  const cart = await cartId();
  const [{ n }] = await q("select coalesce(sum(qty),0)::int n from cart_items where cart_id=$1", [cart ?? ""]);
  const cats = await q("select name,slug from categories where parent_id is null order by position,name");
  const [bar] = await q("select value from settings where key='announcement'");
  const account = user ? "/account" : "/login";
  return (
    <>
      {bar?.value && <p className="bg-moss px-4 py-1.5 text-center text-xs text-white">{bar.value}</p>}
      <header className="sticky top-0 z-30 border-b border-line bg-paper">
        <div className="wrap flex flex-wrap items-center gap-x-6 gap-y-2 py-3">
          <Link href="/" aria-label="9NA home"><Logo /></Link>
          <div className="order-last w-full md:order-none md:w-auto md:flex-1"><SearchBox /></div>
          <nav className="ml-auto flex items-center gap-4 text-sm">
            <Link href={account} className="hidden sm:block">{user ? user.name.split(" ")[0] : "Log in"}</Link>
            <Link href="/wishlist" className="hidden sm:block">Wishlist</Link>
            {user?.role === "admin" && <Link href="/admin" className="link">Admin</Link>}
            <Link href="/cart" className="btn !py-2">Cart <span key={n} className="rise rounded-sm bg-accent px-1.5 text-xs">{n}</span></Link>
          </nav>
        </div>
        <nav aria-label="Categories" className="wrap flex gap-6 overflow-x-auto whitespace-nowrap pb-2 text-sm">
          <Link href="/shop" className="hover:text-accent">All products</Link>
          {cats.map((c) => <Link key={c.slug} href={"/shop?c=" + c.slug} className="hover:text-accent">{c.name}</Link>)}
          <Link href="/shop?sale=1&sort=discount" className="text-accent">Deals</Link>
        </nav>
      </header>
      <main className="wrap min-h-[60vh] py-6">{children}</main>
      <footer className="mt-16 bg-ink pb-24 pt-10 text-sm text-white/75 sm:pb-10">
        <div className="wrap grid gap-8 sm:grid-cols-3">
          <div><Logo light /><p className="mt-2 max-w-xs">A marketplace for everyday things, plainly priced.</p></div>
          <div className="flex flex-col gap-1">
            <Link href="/help">Help, returns and contact</Link><Link href="/account">My orders</Link>
            {user && <form action={logout}><button className="underline">Log out</button></form>}
          </div>
          <div><p className="mb-2 text-white">Get new arrivals by email</p>
            <ActionForm action={subscribe}><div className="flex gap-2 text-ink"><input name="email" type="email" required placeholder="you@example.com" aria-label="Email" /><button className="btn-accent">Subscribe</button></div></ActionForm>
          </div>
        </div>
      </footer>
      <nav aria-label="Quick links" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-line bg-paper text-center text-xs sm:hidden">
        {[["/", "Home"], ["/shop", "Browse"], ["/wishlist", "Wishlist"], [account, "Account"]].map(([h, l]) => <Link key={l} href={h} className="py-4">{l}</Link>)}
      </nav>
    </>
  );
}
