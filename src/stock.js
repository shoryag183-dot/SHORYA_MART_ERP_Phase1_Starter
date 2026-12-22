// Excel ki rows ko products se milakar naya stock nikalta hai
const ALIASES = {
  barcode: ["barcode", "bar code", "ean", "बारकोड"],
  name: ["product name", "product", "item name", "item", "name", "maal", "सामान", "नाम"],
  qty: ["qty", "quantity", "matra", "मात्रा"],
  rate: ["rate", "price", "दर", "भाव"],
  saleRate: ["sale rate", "sales rate", "selling rate", "sell rate"],
  unit: ["unit", "इकाई"],
  category: ["category"],
  brand: ["brand"],
};
const clean = s => String(s || "").toLowerCase().replace(/[._*]+/g, " ").replace(/\s+/g, " ").trim();
const round = n => Math.round(n * 1000) / 1000;
const number = s => /^\d+(\.\d+)?$/.test(s.replace(/,/g, "")) ? Number(s.replace(/,/g, "")) : NaN;

export function planImport(type, rows, products) {
  const [head, ...body] = rows;
  if (!head || !body.length) throw new Error("File khali hai.");
  const col = {};
  head.values.forEach((h, i) => {
    const field = Object.keys(ALIASES).find(f => ALIASES[f].includes(clean(h)));
    if (!field) return;
    if (field in col) throw new Error(`Do column ek hi cheez ke hain: "${h}"`);
    col[field] = i;
  });
  if (!("qty" in col)) throw new Error("'Qty' column nahi mila. Pehli line mein column ke naam hone chahiye.");
  if (!("barcode" in col) && !("name" in col)) throw new Error("'Barcode' ya 'Product Name' column chahiye.");

  const next = products.map(p => ({ ...p })), changes = new Map(), errors = [];
  let added = 0;
  body.forEach(({ line, values }) => {
    const get = f => (f in col ? values[col[f]] || "" : "");
    const fail = message => errors.push({ line, message });
    const barcode = get("barcode"), name = get("name"), unit = get("unit").toUpperCase();
    const qty = round(number(get("qty"))), rate = get("rate") ? number(get("rate")) : null;
    if (!barcode && !name) return fail("Barcode ya product ka naam khali hai");
    if (/^\d(\.\d+)?e\+\d+$/i.test(barcode)) return fail("Barcode kharab ho gaya hai; Excel mein column ko Text rakhein");
    if (!(qty > 0)) return fail("Qty 0 se badi sankhya honi chahiye");
    if (Number.isNaN(rate)) return fail("Rate mein sirf sankhya likhein");

    const sameName = name ? next.filter(p => clean(p.name) === clean(name)) : [];
    let found = barcode ? next.filter(p => p.barcode === barcode) : [];
    // barcode na mile to naam se milao, par alag barcode wale product se nahi
    if (!found.length) found = sameName.filter(p => !barcode || !p.barcode);
    if (found.length > 1) return fail("Is naam/barcode ke ek se zyada product hain");
    let p = found[0];
    if (!p) {
      if (barcode && sameName.length) return fail(`"${name}" ka barcode catalogue se alag hai`);
      if (type !== "purchase" || !name) return fail(`Product nahi mila: ${name || barcode}`);
      p = { id: Date.now() + line, name, barcode, category: get("category") || "Other", brand: get("brand"), unit: unit || "PCS", buy: 0, sell: 0, qty: 0, min: 0 };
      next.push(p); added++;
    } else if (unit && unit !== String(p.unit).toUpperCase()) return fail(`Unit alag hai: catalogue mein ${p.unit}`);

    const before = Number(p.qty) || 0;
    if (type === "sale" && qty > before) return fail(`Stock kam hai: ${p.name} sirf ${before} ${p.unit}`);
    if (!changes.has(p.id)) changes.set(p.id, { id: p.id, name: p.name, unit: p.unit, before });
    p.qty = round(before + (type === "purchase" ? qty : -qty));
    if (rate !== null) p[type === "purchase" ? "buy" : "sell"] = rate;
    if (type === "purchase" && get("saleRate")) {
      const saleRate = number(get("saleRate"));
      if (Number.isNaN(saleRate)) return fail("Sale Rate mein sirf sankhya likhein");
      p.sell = saleRate;
    }
    changes.get(p.id).after = p.qty;
  });
  return { next, changes: [...changes.values()], errors, added, count: body.length };
}
