import { login, register } from "@/lib/actions";
import { ActionForm } from "@/components/ui";

export const metadata = { title: "Log in" };
export default async function Login({ searchParams }: any) {
  const next = String((await searchParams).next ?? "");
  return (
    <div className="mx-auto grid max-w-3xl gap-10 py-6 md:grid-cols-2">
      <ActionForm action={login} className="space-y-3"><h1>Log in</h1>
        <input type="hidden" name="next" value={next} />
        <label className="block"><span>Email</span><input name="email" type="email" autoComplete="email" required /></label>
        <label className="block"><span>Password</span><input name="password" type="password" autoComplete="current-password" required /></label>
        <button className="btn w-full">Log in</button>
      </ActionForm>
      <ActionForm action={register} className="space-y-3"><h1>Create account</h1>
        <input type="hidden" name="next" value={next} />
        <label className="block"><span>Name</span><input name="name" autoComplete="name" required /></label>
        <label className="block"><span>Email</span><input name="email" type="email" autoComplete="email" required /></label>
        <label className="block"><span>Password (8+ characters)</span><input name="password" type="password" autoComplete="new-password" minLength={8} required /></label>
        <button className="btn-line w-full">Create account</button>
      </ActionForm>
    </div>
  );
}
