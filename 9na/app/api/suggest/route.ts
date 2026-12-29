import { cards, searchIds } from "@/lib/store";
export async function GET(req: Request) {
  const ids = (await searchIds((new URL(req.url).searchParams.get("q") ?? "").slice(0, 80))).slice(0, 6);
  const found = ids.length ? await cards("p.id=any($1::int[])", [ids], undefined, 6) : [];
  return Response.json(found.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)));
}
