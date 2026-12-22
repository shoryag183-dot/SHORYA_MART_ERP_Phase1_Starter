// Dashboard ke liye: bill + Excel sales - sales return
import { planImport } from "./stock";

const load = key => JSON.parse(localStorage.getItem(key) || "[]");

export function salesSummary(products) {
  const byId = new Map(products.map(p => [String(p.id), p]));
  const entries = [];
  const add = (at, amount, qty, cost) => entries.push({ day: new Date(at).toDateString(), amount, profit: amount - qty * (Number(cost) || 0) });

  load("sm_bills").forEach(b => b.items.forEach(i => add(b.at, i.amount, i.qty, i.cost ?? byId.get(String(i.id))?.buy)));
  const stocked = products.map(p => ({ ...p, qty: 1e9 }));
  load("sm_imports").filter(x => x.type === "sale").forEach(x => {
    const [head, ...body] = x.rows;
    body.forEach(row => {
      // stock ki rok hatane ke liye badi qty; "sale" se row ka rate sell mein aata hai, buy nahi badalta
      const { changes, next } = planImport("sale", [head, row], stocked);
      const p = next.find(n => n.id === changes[0]?.id);
      if (!p) return; // product delete ho chuka hai
      const qty = Math.round((changes[0].before - changes[0].after) * 1000) / 1000;
      add(x.at, qty * (Number(p.sell) || 0), qty, p.buy);
    });
  });
  load("sm_returns").filter(r => r.type === "sale").forEach(r => add(r.at, -r.amount, -r.qty, byId.get(String(r.productId))?.buy));

  const sum = (day, key) => Math.round(entries.filter(e => e.day === day).reduce((a, e) => a + e[key], 0) * 100) / 100;
  const week = [6, 5, 4, 3, 2, 1, 0].map(back => {
    const d = new Date(); d.setDate(d.getDate() - back);
    return { label: d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }), amount: sum(d.toDateString(), "amount") };
  });
  const today = new Date().toDateString();
  return { sales: sum(today, "amount"), profit: sum(today, "profit"), week,
    bills: load("sm_bills").filter(b => new Date(b.at).toDateString() === today).length };
}
