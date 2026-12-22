import React, { useState } from "react";
import { records } from "./records";

const load = (key, fallback) => JSON.parse(localStorage.getItem(key) || "null") || fallback;
const round = n => Math.round(n * 1000) / 1000;
const money = n => "₹" + Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });
const empty = { billNo: "", id: "", qty: "", rate: "", party: "", reason: "" };

// bill ka kitna maal abhi wapas ho sakta hai
function leftOnBill(bill, id, returns) {
  const sold = bill.items.filter(i => String(i.id) === String(id)).reduce((a, i) => a + i.qty, 0);
  const back = returns.filter(r => r.type === "sale" && r.billNo === bill.no && String(r.productId) === String(id)).reduce((a, r) => a + r.qty, 0);
  return round(sold - back);
}

export default function Returns({ type, products, save }) {
  const sale = type === "sale";
  const [f, setF] = useState(empty), [msg, setMsg] = useState(null);
  const [returns, setReturns] = useState(() => load("sm_returns", []));
  const bills = sale ? load("sm_bills", []) : [];
  const bill = bills.find(b => String(b.no) === f.billNo);
  const choices = bill ? products.filter(p => bill.items.some(i => i.id === p.id)) : products;
  const product = choices.find(p => String(p.id) === f.id);
  const set = patch => { setMsg(null); setF(old => ({ ...old, ...patch })); };

  function pick(id) {
    const p = products.find(x => String(x.id) === id);
    const item = bill?.items.find(i => String(i.id) === id);
    set({ id, rate: String((item ? item.rate : sale ? p?.sell : p?.buy) || "") });
  }
  const [find, setFind] = useState("");
  const done = records(type, products).filter(r => [r.name, r.source, r.party].join(" ").toLowerCase().includes(find.toLowerCase()));
  function startReturn(r) {
    setMsg(null);
    setF({ ...empty, billNo: r.billNo ? String(r.billNo) : "", id: String(r.id), rate: String(r.rate || ""), party: r.party || "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function submit(e) {
    e.preventDefault();
    const latest = load("sm_products", products).map(p => ({ ...p })), all = load("sm_returns", []);
    const p = latest.find(x => String(x.id) === f.id), qty = round(Number(f.qty)), rate = Number(f.rate);
    const bad = text => setMsg({ bad: true, text });
    if (!p) return bad("Product chunein");
    if (!(qty > 0)) return bad("Qty 0 se badi likhein");
    if (!(rate >= 0) || f.rate === "") return bad("Rate likhein");
    if (!f.reason.trim()) return bad("Return ki wajah likhein");
    if (bill && qty > leftOnBill(bill, p.id, all)) return bad(`Is bill se sirf ${leftOnBill(bill, p.id, all)} ${p.unit} wapas ho sakta hai`);
    if (!sale && qty > Number(p.qty)) return bad(`Stock mein sirf ${p.qty} ${p.unit} hai`);
    if (!window.confirm(`${p.name}: ${qty} ${p.unit} ${sale ? "Sales" : "Purchase"} Return save karein?`)) return;
    p.qty = round(Number(p.qty) + (sale ? qty : -qty));
    const entry = { type, productId: p.id, name: p.name, unit: p.unit, qty, rate, amount: Math.round(qty * rate * 100) / 100,
      billNo: bill ? bill.no : null, party: f.party.trim() || bill?.customer || "", reason: f.reason.trim(), at: new Date().toISOString() };
    localStorage.setItem("sm_returns", JSON.stringify([...all, entry]));
    save(latest);
    setReturns([...all, entry]); setF(empty);
    setMsg({ text: `Return save ho gaya. ${p.name} ka stock ab ${p.qty} ${p.unit}. Amount: ${money(entry.amount)}` });
  }
  const history = returns.filter(r => r.type === type).slice().reverse();

  return <>
    <form className="panel returnform" onSubmit={submit} noValidate>
      <h3>{sale ? "Sales Return (customer ne maal lautaya)" : "Purchase Return (supplier ko maal lautaya)"}</h3>
      <div className="formgrid">
        {sale && <label>Bill Number<select value={f.billNo} onChange={e => set({ billNo: e.target.value, id: "", rate: "" })}>
          <option value="">Bina bill ke</option>
          {bills.slice().reverse().map(b => <option key={b.no} value={b.no}>#{b.no} · {b.customer || "Customer"} · {money(b.total)}</option>)}
        </select></label>}
        <label>Product *<select value={f.id} onChange={e => pick(e.target.value)}>
          <option value="">Product chunein</option>
          {choices.map(p => <option key={p.id} value={p.id}>{p.name} ({bill ? `wapas ho sakta: ${leftOnBill(bill, p.id, returns)}` : `stock: ${p.qty}`} {p.unit})</option>)}
        </select></label>
        <label>Qty *{product ? ` (${product.unit})` : ""}<input type="number" min="0" step="any" value={f.qty} onChange={e => set({ qty: e.target.value })} /></label>
        <label>Rate ₹ *<input type="number" min="0" step="any" value={f.rate} onChange={e => set({ rate: e.target.value })} /></label>
        <label>{sale ? "Customer ka naam" : "Supplier ka naam"}<input value={f.party} onChange={e => set({ party: e.target.value })} /></label>
        <label>Wajah *<input value={f.reason} onChange={e => set({ reason: e.target.value })} placeholder="Jaise: kharab maal, expiry" /></label>
      </div>
      {msg && <div className={"notice" + (msg.bad ? " bad" : "")}>{msg.text}</div>}
      <button className="btn primary" type="submit">Return Save Karein</button>
    </form>
    <div className="panel tablepanel returnform"><div className="panelhead"><div><h3>{sale ? "Kya Becha" : "Kya Kharida"}</h3><p>{sale ? "Bill aur sales Excel" : "Purchase Excel"} · Return ke liye line ka button dabayein</p></div>
      <div className="search"><input placeholder="Product, bill ya file..." value={find} onChange={e => setFind(e.target.value)} /></div></div>
      <div className="tablewrap scroll"><table className="done"><thead><tr><th>TAREEKH</th><th>BILL / FILE</th><th>PRODUCT</th><th>QTY</th><th>RATE</th><th></th></tr></thead>
        <tbody>{done.length ? done.map((r, i) => <tr key={i}><td>{new Date(r.at).toLocaleDateString("en-IN")}</td><td>{r.source}{r.party ? " · " + r.party : ""}</td><td>{r.name}</td><td>{r.qty} {r.unit}</td><td>{money(r.rate)}</td><td><button type="button" className="textbtn" onClick={() => startReturn(r)}>Return</button></td></tr>)
          : <tr><td colSpan="6" className="noresults">Abhi koi {sale ? "sale" : "purchase"} record nahi.</td></tr>}</tbody></table></div></div>
    <div className="panel tablepanel"><div className="panelhead"><h3>Return History</h3></div>
      <div className="tablewrap"><table><thead><tr><th>TAREEKH</th><th>PRODUCT</th><th>QTY</th><th>AMOUNT</th><th>BILL</th><th>NAAM</th><th>WAJAH</th></tr></thead>
        <tbody>{history.length ? history.map((r, i) => <tr key={i}><td>{new Date(r.at).toLocaleDateString("en-IN")}</td><td>{r.name}</td><td>{r.qty} {r.unit}</td><td>{money(r.amount)}</td><td>{r.billNo ? "#" + r.billNo : "-"}</td><td>{r.party || "-"}</td><td>{r.reason}</td></tr>)
          : <tr><td colSpan="7" className="noresults">Abhi koi return nahi.</td></tr>}</tbody></table></div></div>
  </>;
}
