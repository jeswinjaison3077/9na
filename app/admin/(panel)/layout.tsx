import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { logout } from "@/lib/actions";
import { Logo } from "@/components/logo";
import { SideNav } from "@/components/ios";
export const metadata = { title: "Admin", robots: { index: false } };
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const links: [string, string, string][] = [["/admin", "Dashboard", "chart"], ["/admin/products", "Products", "box"], ["/admin/products/new", "Add product", "plus"], ["/admin/categories", "Categories", "folder"], ["/admin/orders", "Orders", "truck"], ["/admin/customers", "Customers", "user"], ["/admin/promotions", "Promotions", "tag"], ["/admin/homepage", "Homepage", "image"]];
  return (
    <div className="md:grid md:min-h-screen md:grid-cols-[230px_1fr]">
      <aside className="border-b border-black/10 bg-white p-4 text-sm md:border-b-0 md:border-r print:hidden">
        <Logo />
        <nav className="mt-4 flex gap-1 overflow-x-auto whitespace-nowrap md:flex-col">
          <SideNav links={links} />
          <Link href="/" className="px-2 py-2 text-mute hover:text-ink">View store ↗</Link>
          <form action={logout}><button className="px-2 py-2 text-accent">Log out</button></form>
        </nav>
      </aside>
      <main className="min-w-0 p-4 md:p-8">{children}</main>
    </div>
  );
}
