import { login } from "@/lib/actions";
import { ActionForm } from "@/components/ui";
import { Logo } from "@/components/logo";
export const metadata = { title: "Admin login", robots: { index: false } };
export default function AdminLogin() {
  return (
    <ActionForm action={login} className="mx-auto max-w-xs space-y-3 px-4 py-24">
      <Logo /><h1>Store admin</h1><input type="hidden" name="admin" value="1" />
      <label className="block"><span>Email</span><input name="email" type="email" autoComplete="email" required /></label>
      <label className="block"><span>Password</span><input name="password" type="password" autoComplete="current-password" required /></label>
      <button className="btn w-full">Log in</button>
    </ActionForm>
  );
}
