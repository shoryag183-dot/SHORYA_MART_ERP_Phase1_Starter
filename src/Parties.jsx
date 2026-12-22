import React, { useRef, useState } from "react";
import { readSheet } from "./xlsx";
import { blank, loadParties, saveParties, tidy, problem, upsert, importParties } from "./party";
import { records } from "./records";

export default function Parties({ kind, products }) {
  const label = kind === "customer" ? "Customer" : "Supplier";
  const [list, setList] = useState(() => loadParties(kind));
  const [form, setForm] = useState(blank), [editing, setEditing] = useState(null);
  const [msg, setMsg] = useState(null), [search, setSearch] = useState("");
  const input = useRef(null);
  const bought = kind === "supplier" ? records("purchase", products) : [];
  const itemsOf = id => [...new Set(bought.filter(r => r.supplierId === id).map(r => r.name))];
  const shown = list.filter(x => [x.name, x.mobile, x.address, ...(kind === "supplier" ? itemsOf(x.id) : [])].join(" ").toLowerCase().includes(search.toLowerCase()));
  const commit = next => { saveParties(kind, next); setList(next); };
  const reset = () => { setForm(blank); setEditing(null); };

  function submit(e) {
    e.preventDefault();
    const d = tidy(form);
    if (problem(d)) return setMsg({ bad: true, text: problem(d) });
    if (editing) {
      commit(loadParties(kind).map(x => x.id === editing ? { ...x, ...d } : x));
      setMsg({ text: `${label} update ho gaya.` });
    } else {
      const r = upsert(loadParties(kind), d);
      commit(r.list);
      setMsg(r.added ? { text: `${label} jud gaya.` } : { bad: true, text: `Yeh ${label.toLowerCase()} pehle se hai. Badalne ke liye list mein Edit dabayein.` });
    }
    reset();
  }
  async function upload(e) {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    try {
      const r = importParties(kind, (await readSheet(file)).rows);
      if (r.errors.length) return setMsg({ bad: true, text: "Kuch bhi save nahi hua. " + r.errors.slice(0, 10).join(" | ") });
      setList(loadParties(kind));
      setMsg({ text: `${r.added} naye ${label.toLowerCase()} jude, ${r.old} pehle se the.` });
    } catch (err) { setMsg({ bad: true, text: err instanceof TypeError ? "File padhi nahi ja saki." : err.message }); }
  }
  function remove(x) {
    if (!window.confirm(`${x.name} ko delete karein?`)) return;
    commit(loadParties(kind).filter(y => y.id !== x.id));
    if (editing === x.id) reset();
  }
  const field = (key, text) => <label>{text}<input value={form[key]} onChange={e => { setMsg(null); setForm({ ...form, [key]: e.target.value }); }} /></label>;

  return <>
    <form className="panel returnform" onSubmit={submit}>
      <div className="panelhead"><div><h3>{editing ? `${label} Badlein` : `Naya ${label}`}</h3><p>Excel columns: Name, Mobile, Address, GSTIN</p></div>
        <button type="button" className="btn secondary" onClick={() => input.current.click()}>Excel se Add Karein</button>
        <input ref={input} type="file" accept=".xlsx,.csv" hidden onChange={upload} /></div>
      <div className="formgrid">{field("name", "Naam *")}{field("mobile", "Mobile")}{field("address", "Address")}{field("gstin", "GSTIN")}</div>
      {msg && <div className={"notice" + (msg.bad ? " bad" : "")}>{msg.text}</div>}
      <button className="btn primary" type="submit">{editing ? "Update Karein" : `${label} Save Karein`}</button>
      {editing && <button type="button" className="btn secondary" onClick={reset}>Cancel</button>}
    </form>
    <div className="panel tablepanel returnform"><div className="panelhead"><h3>{label} List ({list.length})</h3>
      <div className="search"><input placeholder={kind === "supplier" ? "Naam, mobile ya product..." : "Naam ya mobile..."} value={search} onChange={e => setSearch(e.target.value)} /></div></div>
      <div className="tablewrap"><table className="parties"><thead><tr><th>NAAM</th><th>MOBILE</th><th>ADDRESS</th><th>GSTIN</th>{kind === "supplier" && <th>KYA SUPPLY KARTA HAI</th>}<th></th></tr></thead>
        <tbody>{shown.length ? shown.map(x => <tr key={x.id}><td>{x.name}</td><td>{x.mobile || "-"}</td><td>{x.address || "-"}</td><td>{x.gstin || "-"}</td>
          {kind === "supplier" && <td className="wrap">{itemsOf(x.id).join(", ") || "-"}</td>}
          <td><button className="textbtn" onClick={() => { setEditing(x.id); setForm({ ...blank, ...x }); setMsg(null); window.scrollTo({ top: 0 }); }}>Edit</button><button className="delete" onClick={() => remove(x)}>Delete</button></td></tr>)
          : <tr><td colSpan="6" className="noresults">Abhi koi {label.toLowerCase()} nahi.</td></tr>}</tbody></table></div></div>
  </>;
}
