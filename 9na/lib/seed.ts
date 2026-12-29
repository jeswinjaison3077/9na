import type { Q } from "./db";

// Demo data, inserted only into an empty database. Delete it from the admin panel.
export async function seed(q: Q) {
  if ((await q("select 1 from settings where key='seeded'")).length) return;
  const cat: Record<string, number> = {};
  const add = async (name: string, slug: string, parent?: string, pos = 0) => {
    const [r] = await q("insert into categories(name,slug,parent_id,position) values($1,$2,$3,$4) returning id",
      [name, slug, parent ? cat[parent] : null, pos]);
    cat[slug] = r.id;
  };
  await add("Electronics", "electronics", undefined, 1);
  await add("Fashion", "fashion", undefined, 2);
  await add("Home & Kitchen", "home-kitchen", undefined, 3);
  await add("Books", "books", undefined, 4);
  await add("Audio", "audio", "electronics");
  await add("Accessories", "accessories", "electronics");
  await add("Men", "men", "fashion");
  await add("Kitchen", "kitchen", "home-kitchen");

  // name, brand, category, price, mrp, stock, sizes, colors, featured, bestseller
  const items: [string, string, string, number, number, number, string[], string[], boolean, boolean][] = [
    ["Sample Wireless Headphones", "Demo Audio", "audio", 2499, 3999, 25, [""], ["Black", "Sand"], true, true],
    ["Sample Bluetooth Speaker", "Demo Audio", "audio", 1799, 2499, 4, [""], [""], false, true],
    ["Sample USB-C Charger 65W", "Demo Tech", "accessories", 1299, 1999, 60, [""], [""], false, false],
    ["Sample Mechanical Keyboard", "Demo Tech", "accessories", 3299, 4499, 0, [""], [""], true, false],
    ["Sample Cotton Oxford Shirt", "Demo Wear", "men", 999, 1799, 12, ["S", "M", "L"], ["White", "Blue"], true, false],
    ["Sample Everyday Tee", "Demo Wear", "men", 449, 699, 30, ["M", "L", "XL"], ["Charcoal"], false, true],
    ["Sample Steel Water Bottle", "Demo Home", "kitchen", 599, 899, 80, ["750 ml", "1 L"], [""], false, true],
    ["Sample Cast Iron Pan", "Demo Home", "kitchen", 1499, 1999, 15, [""], [""], true, false],
    ["Sample Notebook Set", "Demo Press", "books", 299, 399, 100, [""], [""], false, false],
  ];
  let n = 0;
  for (const [name, brand, c, price, mrp, stock, sizes, colors, f, b] of items) {
    n++;
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const [p] = await q(
      `insert into products(name,slug,brand,category_id,description,highlights,specs,warranty,status,featured,bestseller)
       values($1,$2,$3,$4,$5,$6,$7,$8,'published',$9,$10) returning id`,
      [name, slug, brand, cat[c], "A demonstration product. Replace it with your own from the admin panel.",
        "Demo listing\nEditable in /admin", "Brand: " + brand, "No warranty on demo items", f, b]);
    let v = 0;
    for (const s of sizes) for (const col of colors) {
      await q("insert into variants(product_id,sku,size,color,price,mrp,stock) values($1,$2,$3,$4,$5,$6,$7)",
        [p.id, `9NA-${String(n).padStart(3, "0")}-${++v}`, s, col, price * 100, mrp * 100, stock]);
    }
  }
  await q("insert into coupons(code,kind,value,min_total,first_order) values('WELCOME10','percent',10,50000,true),('FREESHIP','shipping',0,0,false) on conflict do nothing");
  await q("insert into banners(title,subtitle,link,position) values('Good things, plainly priced.','Electronics, fashion, home and books in one place.','/shop',1)");
  await q("insert into settings(key,value) values('seeded','1'),('announcement','Free delivery on orders above ₹999 · Cash on Delivery available'),('sections','featured,categories,bestsellers,new,deals')");
}
