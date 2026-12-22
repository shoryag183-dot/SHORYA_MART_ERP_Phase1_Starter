import React, { useMemo, useRef, useState } from "react";

const money = n => "₹" + Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });
const load = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key) || "null") ?? fallback; } catch { return fallback; } };
const round = n => Math.round(n * 100) / 100;

export default function VoiceBilling({ products, save }) {
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [customer, setCustomer] = useState("");
  const [cart, setCart] = useState([]);
  const [error, setError] = useState("");
  const [bill, setBill] = useState(null);
  const recognitionRef = useRef(null);

  const lines = useMemo(() => cart.map((c, i) => {
    const p = products.find(x => String(x.id) === String(c.id));
    return p ? { ...c, product: p, amount: round(Number(c.qty || 0) * Number(c.rate || 0)) } : null;
  }).filter(Boolean), [cart, products]);
  const total = round(lines.reduce((sum, x) => sum + x.amount, 0));

  function startListening() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { setError("Is browser mein voice typing support nahi hai. Chrome mein website kholkar try karein."); return; }
    const rec = new SR();
    rec.lang = "hi-IN"; rec.continuous = false; rec.interimResults = false;
    rec.onstart = () => { setListening(true); setError(""); };
    rec.onresult = e => {
      const text = e.results?.[0]?.[0]?.transcript || "";
      setTranscript(old => (old ? old + " " : "") + text);
      addSpokenItems(text);
    };
    rec.onerror = e => setError("Mic error: " + (e.error || "Dobara permission dein."));
    rec.onend = () => setListening(false);
    recognitionRef.current = rec; rec.start();
  }
  function stopListening() { recognitionRef.current?.stop(); setListening(false); }

  function addSpokenItems(text) {
    const normalized = text.toLowerCase().replace(/[।,;]+/g, " ");
    const matches = products.filter(p => {
      const name = String(p.name || "").toLowerCase();
      const brand = String(p.brand || "").toLowerCase();
      return normalized.includes(name) || (brand.length > 2 && normalized.includes(brand) && normalized.includes(name.split(" ")[0]));
    });
    if (!matches.length) { setError("Bole gaye shabdon se catalogue mein item nahi mila. Item ko neeche manually add karein."); return; }
    setCart(old => {
      const next = [...old];
      matches.forEach(p => {
        const escaped = String(p.name).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const before = normalized.slice(0, normalized.indexOf(p.name.toLowerCase()));
        const qtyMatch = before.match(/(\d+(?:\.\d+)?)\s*$/);
        const qty = qtyMatch ? Number(qtyMatch[1]) : 1;
        const existing = next.find(x => String(x.id) === String(p.id));
        if (existing) existing.qty = round(Number(existing.qty) + qty);
        else next.push({ id: p.id, qty, rate: Number(p.sell) > 0 ? p.sell : "" });
      });
      return next;
    });
    setError("");
  }
  function addManual(p) {
    setCart(old => old.some(x => String(x.id) === String(p.id)) ? old : [...old, { id:p.id, qty:1, rate:Number(p.sell)>0?p.sell:"" }]);
  }
  function update(id, patch) { setCart(old => old.map(x => String(x.id) === String(id) ? {...x,...patch} : x)); }
  function saveBill() {
    const latest = load("sm_products", products).map(p => ({...p}));
    const items = [];
    for (const c of cart) {
      const p = latest.find(x => String(x.id) === String(c.id));
      const qty = Number(c.qty), rate = Number(c.rate);
      if (!p) { setError("Ek product ab catalogue mein nahi hai."); return; }
      if (!(qty > 0)) { setError(`${p.name}: quantity sahi bharein.`); return; }
      if (!(rate > 0)) { setError(`${p.name}: selling rate bharein.`); return; }
      if (qty > Number(p.qty || 0)) { setError(`${p.name}: stock sirf ${p.qty} ${p.unit} hai.`); return; }
      p.qty = round(Number(p.qty) - qty);
      items.push({id:p.id,name:p.name,unit:p.unit,qty,rate,amount:round(qty*rate),cost:Number(p.buy)||0});
    }
    if (!items.length) { setError("Pehle bolkar ya catalogue se item add karein."); return; }
    const bills = load("sm_bills", []);
    const made = {no:bills.length+1,at:new Date().toISOString(),customer:customer.trim(),items,total:round(items.reduce((a,i)=>a+i.amount,0)),source:"voice"};
    localStorage.setItem("sm_bills", JSON.stringify([...bills,made]));
    save(latest); setBill(made); setCart([]); setError("");
  }

  return <div className="panel voicebilling">
    <div className="panelhead"><div><h3>AI Assistant · Voice Billing</h3><p>Bolkar items add karein, phir bill check karke save karein</p></div><span className="pill">Voice billing</span></div>
    <div className="voice-controls">
      <button className={"btn " + (listening ? "secondary" : "primary")} onClick={listening ? stopListening : startListening}>{listening ? "■ Listening band karein" : "🎤 Mic chalu karein"}</button>
      <button className="btn secondary" onClick={()=>{setTranscript("");setError("");}}>Clear voice text</button>
    </div>
    <p className="muted">Udaharan: “Parle-G biscuit, do packet” — browser microphone permission maangega.</p>
    {transcript && <div className="voice-transcript"><b>Aapne kaha:</b> {transcript}</div>}
    <label className="voice-label">Customer ka naam (optional)<input className="field" value={customer} onChange={e=>setCustomer(e.target.value)} placeholder="Customer name"/></label>
    <div className="voice-add"><select className="field" id="voice-product-select" defaultValue=""><option value="">Catalogue se item add karein</option>{products.map(p=><option key={p.id} value={p.id}>{p.name} · Stock {p.qty} {p.unit}</option>)}</select><button className="btn secondary" onClick={()=>{const id=document.getElementById("voice-product-select")?.value;const p=products.find(x=>String(x.id)===String(id));if(p)addManual(p);}}>Add item</button></div>
    <div className="tablewrap"><table><thead><tr><th>ITEM</th><th>STOCK</th><th>QTY</th><th>RATE ₹</th><th>AMOUNT</th><th></th></tr></thead><tbody>
      {lines.map(x=><tr key={x.id}><td><b>{x.product.name}</b></td><td>{x.product.qty} {x.product.unit}</td><td><input className="voice-number" type="number" min="0" step="any" value={x.qty} onChange={e=>update(x.id,{qty:e.target.value})}/></td><td><input className="voice-number" type="number" min="0" step="any" placeholder="Rate required" value={x.rate} onChange={e=>update(x.id,{rate:e.target.value})}/></td><td>{money(x.amount)}</td><td><button className="delete" onClick={()=>setCart(old=>old.filter(c=>String(c.id)!==String(x.id)))}>Remove</button></td></tr>)}
      {!lines.length&&<tr><td colSpan="6" className="noresults">Abhi koi item add nahi hua.</td></tr>}
    </tbody></table></div>
    {lines.some(x=>!(Number(x.rate)>0))&&<div className="notice bad">Jin items ka selling rate catalogue mein nahi hai, unka rate yahin bharein.</div>}
    {error&&<div className="notice bad">{error}</div>}
    <div className="total"><span>Total</span><b>{money(total)}</b></div>
    <button className="btn primary full" disabled={!lines.length} onClick={saveBill}>Confirm Bill · Stock Update Karein</button>
    {bill&&<div className="notice" style={{marginTop:12}}>Bill #{bill.no} save ho gaya. Is browser ke stock aur sales records update ho gaye.</div>}
    <p className="muted">Note: ye version isi browser ke local data ko update karta hai. Alag phone/computer par sync ke liye cloud database integration alag se karni hogi.</p>
  </div>;
}
