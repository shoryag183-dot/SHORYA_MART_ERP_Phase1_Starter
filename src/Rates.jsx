import React, { useState } from "react";

export default function Rates({ products, save }) {
  const [edit, setEdit] = useState({}), [search, setSearch] = useState(""), [only, setOnly] = useState(false), [msg, setMsg] = useState("");
  const shown = products.filter(p => (p.name + " " + p.barcode).toLowerCase().includes(search.toLowerCase()) && (!only || !(Number(p.sell) > 0)));
  const value = (p, k) => edit[p.id]?.[k] ?? (p[k] || "");
  const change = (id, k, v) => { setMsg(""); setEdit(old => ({ ...old, [id]: { ...old[id], [k]: v } })); };
  const count = Object.keys(edit).length;
  function saveAll() {
    if (Object.values(edit).some(r => Object.values(r).some(v => v !== "" && !(Number(v) >= 0)))) return setMsg("Rate mein sahi sankhya likhein.");
    save(products.map(p => edit[p.id] ? { ...p, ...Object.fromEntries(Object.entries(edit[p.id]).map(([k, v]) => [k, Number(v) || 0])) } : p));
    setEdit({}); setMsg("Rate save ho gaye.");
  }
  return <div className="panel tablepanel rates">
    <div className="panelhead"><div><h3>Rate Set Karein</h3><p>Yahan set kiya Sale Rate bill mein apne aap aayega</p></div>
      <button className="btn primary" disabled={!count} onClick={saveAll}>Rate Save Karein{count ? ` (${count})` : ""}</button></div>
    <div className="toolbar"><div className="search"><input placeholder="Naam ya barcode..." value={search} onChange={e => setSearch(e.target.value)} /></div>
      <label className="muted"><input type="checkbox" checked={only} onChange={e => setOnly(e.target.checked)} /> Sirf bina sale rate wale</label></div>
    {msg && <div className="notice">{msg}</div>}
    <div className="tablewrap"><table><thead><tr><th>PRODUCT</th><th>PURCHASE RATE ₹</th><th>SALE RATE ₹</th></tr></thead>
      <tbody>{shown.length ? shown.map(p => <tr key={p.id}><td>{p.name} ({p.unit})</td>
        {["buy", "sell"].map(k => <td key={k}><input type="number" min="0" step="any" aria-label={`${k} ${p.name}`} value={value(p, k)} onChange={e => change(p.id, k, e.target.value)} /></td>)}</tr>)
        : <tr><td colSpan="3" className="noresults">Koi product nahi.</td></tr>}</tbody></table></div>
  </div>;
}
