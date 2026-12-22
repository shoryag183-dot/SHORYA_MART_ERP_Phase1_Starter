// kya becha / kya kharida: bills aur Excel uploads ki line-by-line list
import { planImport } from "./stock";
import { loadParties } from "./party";

const load = key => JSON.parse(localStorage.getItem(key) || "[]");

export function records(type, products) {
  const lines = [];
  if (type === "sale") load("sm_bills").forEach(b => b.items.forEach(i => lines.push(
    { at: b.at, source: "Bill #" + b.no, billNo: b.no, party: b.customer, id: i.id, name: i.name, unit: i.unit, qty: i.qty, rate: i.rate })));
  const stocked = products.map(p => ({ ...p, qty: 1e9, sell: type === "sale" ? p.sell : p.buy }));
  const suppliers = loadParties("supplier");
  load("sm_imports").filter(x => x.type === type).forEach(x => {
    const party = suppliers.find(s => s.id === x.supplierId)?.name || "";
    const [head, ...body] = x.rows;
    body.forEach(row => {
      const { changes, next } = planImport("sale", [head, row], stocked);
      const p = next.find(n => n.id === changes[0]?.id);
      if (!p) return; // product delete ho chuka hai
      lines.push({ at: x.at, source: x.file, party, supplierId: x.supplierId, id: p.id, name: p.name, unit: p.unit, rate: Number(p.sell) || 0,
        qty: Math.round((changes[0].before - changes[0].after) * 1000) / 1000 });
    });
  });
  return lines.sort((a, b) => b.at.localeCompare(a.at));
}
