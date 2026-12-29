import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { logout } from "@/lib/actions";
import { Logo } from "@/components/logo";
export const metadata = { title: "Admin", robots: { index: false } };
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const links = [["", "Dashboard"], ["/products", "Products"], ["/products/new", "Add product"], ["/categories", "Categories"], ["/orders", "Orders"], ["/customers", "Customers & support"], ["/promotions", "Promotions"], ["/homepage", "Homepage"]];
  return (
    <div className="md:grid md:min-h-screen md:grid-cols-[210px_1fr]">
      <aside className="bg-ink p-4 text-sm text-white/80 print:hidden">
        <Logo light />
        <nav className="mt-4 flex gap-4 overflow-x-auto whitespace-nowrap md:flex-col md:gap-2">
          {links.map(([h, l]) => <Link key={l} href={"/admin" + h} className="hover:text-white">{l}</Link>)}
          <Link href="/" className="hover:text-white">View store ↗</Link>
          <form action={logout}><button className="hover:text-white">Log out</button></form>
        </nav>
      </aside>
      <main className="min-w-0 p-4 md:p-8">{children}</main>
    </div>
  );
}
