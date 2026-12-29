import fs from "fs";
import { SCHEMA } from "./schema";
import { hashPassword } from "./password";
import { seed } from "./seed";

export type Q = (sql: string, params?: any[]) => Promise<any[]>;
type DB = { q: Q; tx: <T>(fn: (q: Q) => Promise<T>) => Promise<T> };
const g = globalThis as any;

async function open(): Promise<DB> {
  let db: DB;
  if (process.env.DATABASE_URL) {
    const { Pool } = await import("pg");
    const pool = new Pool({ connectionString: process.env.DATABASE_URL });
    db = {
      q: async (s, p) => (await pool.query(s, p)).rows,
      tx: async (fn) => {
        const c = await pool.connect();
        try {
          await c.query("begin");
          const r = await fn(async (s, p) => (await c.query(s, p)).rows);
          await c.query("commit");
          return r;
        } catch (e) { await c.query("rollback"); throw e; } finally { c.release(); }
      },
    };
    await pool.query(SCHEMA);
  } else {
    const { PGlite } = await import("@electric-sql/pglite");
    fs.mkdirSync("data", { recursive: true });
    const pg = new PGlite("data/pg");
    await pg.exec(SCHEMA);
    db = {
      q: async (s, p) => (await pg.query(s, p)).rows as any[],
      tx: (fn) => pg.transaction((t) => fn(async (s, p) => (await t.query(s, p)).rows as any[])) as any,
    };
  }
  await seed(db.q);
  const email = process.env.ADMIN_EMAIL?.toLowerCase().trim();
  const pw = process.env.ADMIN_PASSWORD;
  if (email && pw && pw.length >= 10 && !(await db.q("select 1 from users where role='admin'")).length) {
    await db.q(
      "insert into users(name,email,password_hash,role) values('Owner',$1,$2,'admin') on conflict(email) do nothing",
      [email, hashPassword(pw)],
    );
  }
  return db;
}

function get(): Promise<DB> {
  return (g.__db ??= open().catch((e) => { g.__db = undefined; throw e; }));
}
export const q: Q = async (s, p) => (await get()).q(s, p);
export const tx = async <T>(fn: (q: Q) => Promise<T>) => (await get()).tx(fn);
