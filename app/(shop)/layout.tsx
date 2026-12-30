import Link from "next/link";
import { q } from "@/lib/db";
import { cartId, currentUser } from "@/lib/auth";
import { logout, subscribe } from "@/lib/actions";
import { ActionForm, SearchBox } from "@/components/ui";
import { Logo } from "@/components/logo";
import { NavLink } from "@/components/fx";
import { Icon } from "@/components/icons";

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
      <header className="glass sticky top-0 z-30 border-b border-black/10">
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
          <Link href="/shop" className="nav-link">All products</Link>
          {cats.map((c) => <Link key={c.slug} href={"/shop?c=" + c.slug} className="nav-link">{c.name}</Link>)}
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
      <nav aria-label="Quick links" className="glass fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-black/10 pb-[env(safe-area-inset-bottom)] sm:hidden">
        {([["/", "Home", "M3 11 12 4l9 7v9h-6v-6H9v6H3Z"], ["/shop", "Browse", "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"], ["/wishlist", "Wishlist", "M12 20S4 15 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11Z"], [account, "Account", "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21a8 6 0 0 1 16 0"]]).map(([h, l, d]) => (
          <NavLink key={l} href={h} label={l} className="flex flex-col items-center gap-0.5 py-2 text-xs"><svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden><path d={d} /></svg></NavLink>
        ))}
      </nav>
    </>
  );
}
