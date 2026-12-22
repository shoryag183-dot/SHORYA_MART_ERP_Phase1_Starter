import React, { useState } from "react";
import ExcelUpload from "./ExcelUpload";
import Returns from "./Returns";

const load = (key, fallback) => JSON.parse(localStorage.getItem(key) || "null") || fallback;
const round = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;
const money = n => "₹" + Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });

export default function Sales({ products, save }) {
  const [tab, setTab] = useState("bill");
  return <>
    <div className="tabs">
      <button className={"btn " + (tab === "bill" ? "primary" : "secondary")} onClick={() => setTab("bill")}>Catalogue se Bill</button>
      <button className={"btn " + (tab === "excel" ? "primary" : "secondary")} onClick={() => setTab("excel")}>Excel Upload</button>
      <button className={"btn " + (tab === "return" ? "primary" : "secondary")} onClick={() => setTab("return")}>Sales Return</button>
    </div>
    {tab === "bill" && <Billing products={products} save={save} />}
    {tab === "excel" && <ExcelUpload type="sale" products={products} save={save} />}
    {tab === "return" && <Returns type="sale" products={products} save={save} />}
  </>;
}

function Billing({ products, save }) {
  const [search, setSearch] = useState(""), [category, setCategory] = useState("Sab");
  const [cart, setCart] = useState([]), [customer, setCustomer] = useState("");
  const [error, setError] = useState(""), [bill, setBill] = useState(null);

  const shown = products.filter(p => (category === "Sab" || p.category === category) &&
    [p.name, p.brand, p.barcode].join(" ").toLowerCase().includes(search.trim().toLowerCase()));
  const find = id => products.find(p => p.id === id);
  const lines = cart.filter(c => find(c.id));
  const total = round(lines.reduce((a, c) => a + round((Number(c.qty) || 0) * (Number(c.rate) || 0)), 0));

  function add(p) {
    setError(""); setBill(null);
    setCart(list => {
      const old = list.find(c => c.id === p.id), stock = Number(p.qty) || 0;
      if (old) return list.map(c => c.id === p.id ? { ...c, qty: Math.min(stock, round((Number(c.qty) || 0) + 1, 3)) } : c);
      return [...list, { id: p.id, qty: Math.min(stock, 1), rate: p.sell || "" }];
    });
  }
  const change = (id, patch) => { setError(""); setCart(list => list.map(c => c.id === id ? { ...c, ...patch } : c)); };
  // barcode scanner Enter bhejta hai: seedha bill mein jodo
  function onEnter(e) {
    if (e.key !== "Enter") return;
    const p = products.find(x => x.barcode && x.barcode === search.trim());
    if (p && Number(p.qty) > 0) { add(p); setSearch(""); }
  }
  function saveBill() {
    const latest = load("sm_products", products).map(p => ({ ...p }));
    const items = [];
    for (const c of lines) {
      const p = latest.find(x => x.id === c.id), qty = Number(c.qty), rate = Number(c.rate);
      if (!p) return setError("Ek product list se hat chuka hai. Use bill se hatayein.");
      if (!(qty > 0)) return setError(`${p.name}: qty likhein`);
      if (!(rate > 0)) return setError(`${p.name}: rate likhein`);
      if (qty > Number(p.qty)) return setError(`${p.name}: stock sirf ${p.qty} ${p.unit} hai`);
      p.qty = round(Number(p.qty) - qty, 3);
      items.push({ id: p.id, name: p.name, unit: p.unit, qty, rate, amount: round(qty * rate), cost: Number(p.buy) || 0 });
    }
    const bills = load("sm_bills", []);
    const made = { no: bills.length + 1, at: new Date().toISOString(), customer: customer.trim(), items, total: round(items.reduce((a, i) => a + i.amount, 0)) };
    localStorage.setItem("sm_bills", JSON.stringify([...bills, made]));
    save(latest);
    setBill(made); setCart([]); setCustomer(""); setError("");
  }

  return <div className="pos">
    <div className="panel">
      <div className="search wide"><input autoFocus placeholder="Naam likhein ya barcode scan karein..." value={search} onChange={e => setSearch(e.target.value)} onKeyDown={onEnter} /></div>
      <div className="chips">{["Sab", ...new Set(products.map(p => p.category))].map(c => <button key={c} className={category === c ? "chip on" : "chip"} onClick={() => setCategory(c)}>{c}</button>)}</div>
      <div className="catalog">{shown.map(p => <div className="card" key={p.id}>
        <div className="cardpic">{String(p.name).slice(0, 2).toUpperCase()}</div>
        <b>{p.name}</b>
        <small>{p.brand || "No brand"} · Stock: {p.qty} {p.unit}</small>
        <div className="cardfoot"><strong>{p.sell ? money(p.sell) : "Rate nahi"}</strong>
          <button className="addbtn" disabled={!(Number(p.qty) > 0)} onClick={() => add(p)}>{Number(p.qty) > 0 ? "ADD" : "Khatam"}</button></div>
      </div>)}
        {!shown.length && <p>Koi product nahi mila.</p>}</div>
    </div>
    <div className="panel cart">
      <h3>Bill {lines.length > 0 && `(${lines.length})`}</h3>
      <input className="field" placeholder="Customer ka naam (optional)" value={customer} onChange={e => setCustomer(e.target.value)} />
      {!lines.length && !bill && <p>Product par ADD dabayein.</p>}
      {lines.map(c => { const p = find(c.id); return <div className="cartline" key={c.id}>
        <b>{p.name}</b><button className="delete" onClick={() => setCart(l => l.filter(x => x.id !== c.id))}>Hatayein</button>
        <label>Qty ({p.unit})<input aria-label={"Qty " + p.name} type="number" min="0" step="any" value={c.qty} onChange={e => change(c.id, { qty: e.target.value })} /></label>
        <label>Rate ₹<input aria-label={"Rate " + p.name} type="number" min="0" step="any" value={c.rate} onChange={e => change(c.id, { rate: e.target.value })} /></label>
        <strong>{money((Number(c.qty) || 0) * (Number(c.rate) || 0))}</strong>
      </div>; })}
      {error && <div className="notice bad">{error}</div>}
      {lines.length > 0 && <>
        <div className="total"><span>Total</span><b>{money(total)}</b></div>
        <button className="btn primary full" onClick={saveBill}>Bill Save Karein</button>
      </>}
      {bill && <>
        <div className="notice">Bill #{bill.no} save ho gaya. Stock update ho gaya.</div>
        <div className="receipt">
          <h3>SHORYA MART</h3>
          <p>Bill #{bill.no} · {new Date(bill.at).toLocaleString("en-IN")}{bill.customer && <><br />Customer: {bill.customer}</>}</p>
          <table><thead><tr><th>Item</th><th>Qty</th><th>Rate</th><th>Amount</th></tr></thead>
            <tbody>{bill.items.map(i => <tr key={i.id}><td>{i.name}</td><td>{i.qty}</td><td>{i.rate}</td><td>{i.amount}</td></tr>)}</tbody></table>
          <div className="total"><span>Total</span><b>{money(bill.total)}</b></div>
        </div>
        <button className="btn secondary full" onClick={() => window.print()}>Print Karein</button>
      </>}
    </div>
  </div>;
}
