import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, randomBytes, randomUUID } from "crypto";
import { q } from "./db";

const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const opts = (maxAge: number) => ({ httpOnly: true, sameSite: "lax" as const, secure: process.env.INSECURE_COOKIES !== "1" && process.env.NODE_ENV === "production", path: "/", maxAge });

export async function currentUser() {
  const t = (await cookies()).get("sid")?.value;
  if (!t) return null;
  const [u] = await q(
    "select u.id,u.name,u.email,u.phone,u.role from sessions s join users u on u.id=s.user_id where s.token_hash=$1 and s.expires_at>now() and not u.blocked",
    [sha(t)]);
  return (u as { id: number; name: string; email: string; phone: string; role: string }) ?? null;
}
export async function requireUser(next = "/account") {
  return (await currentUser()) ?? redirect("/login?next=" + encodeURIComponent(next));
}
export async function requireAdmin() {
  const u = await currentUser();
  if (u?.role !== "admin") redirect("/admin/login");
  return u;
}
export async function startSession(userId: number, admin = false) {
  const token = randomBytes(32).toString("hex");
  const age = admin ? 8 * 3600 : 30 * 86400;
  await q("insert into sessions(token_hash,user_id,expires_at) values($1,$2,now()+($3||' seconds')::interval)", [sha(token), userId, String(age)]);
  const jar = await cookies();
  jar.set("sid", token, opts(age));
  // merge the guest cart into the account cart
  const guest = jar.get("cart")?.value;
  if (guest) {
    await q(`insert into cart_items(cart_id,variant_id,qty) select $1,variant_id,qty from cart_items where cart_id=$2
      on conflict(cart_id,variant_id) do update set qty=least(10,cart_items.qty+excluded.qty)`, ["u" + userId, "g" + guest]);
    await q("delete from cart_items where cart_id=$1", ["g" + guest]);
    jar.delete("cart");
  }
}
export async function endSession() {
  const jar = await cookies();
  const t = jar.get("sid")?.value;
  if (t) await q("delete from sessions where token_hash=$1", [sha(t)]);
  jar.delete("sid");
}
/** Cart key for reading. Null when a guest has no cart yet. */
export async function cartId() {
  const u = await currentUser();
  if (u) return "u" + u.id;
  const c = (await cookies()).get("cart")?.value;
  return c ? "g" + c : null;
}
/** Cart key for writing (server actions only, since it may set a cookie). */
export async function ensureCartId() {
  const id = await cartId();
  if (id) return id;
  const c = randomUUID();
  (await cookies()).set("cart", c, opts(30 * 86400));
  return "g" + c;
}
