import React, { useRef, useState } from "react";
import { readSheet } from "./xlsx";
import { planImport } from "./stock";

const load = (key, fallback) => JSON.parse(localStorage.getItem(key) || "null") || fallback;

export default function ExcelUpload({ type, products, save }) {
  const [state, setState] = useState(null);
  const input = useRef(null);
  const label = type === "purchase" ? "Purchase" : "Sales";
  const used = hash => load("sm_imports", []).some(x => x.hash === hash && x.type === type);
  const current = () => load("sm_products", products);

  async function choose(e) {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    try {
      const { rows, hash } = await readSheet(file);
      setState({ file: file.name, rows, hash, repeat: used(hash), plan: planImport(type, rows, current()) });
    } catch (err) {
      setState({ error: err instanceof TypeError ? "File padhi nahi ja saki. Ise .xlsx mein save karke dobara chunein." : err.message });
    }
  }
  function apply() {
    const reason = (state.reason || "").trim();
    // dobara hisaab: preview ke baad stock badla ho sakta hai
    const plan = planImport(type, state.rows, current());
    const repeat = used(state.hash);
    // duplicate file: pehle poochho aur wajah lo
    if (repeat && (!state.asking || !reason)) return setState({ ...state, repeat, asking: true, plan });
    if (plan.errors.length) return setState({ ...state, plan });
    save(plan.next);
    localStorage.setItem("sm_imports", JSON.stringify([...load("sm_imports", []), { type, hash: state.hash, file: state.file, rows: state.rows, ...(repeat && { reason }), at: new Date().toISOString() }]));
    setState({ done: `${plan.count} lines upload ho gayi. Stock update ho gaya.` });
  }
  const plan = state?.plan;
  return <div className="panel tablepanel">
    <div className="panelhead"><div><h3>{label} Excel Upload</h3><p>Columns: Barcode, Product Name, Qty, Rate (.xlsx ya .csv)</p></div>
      <button className="btn primary" onClick={() => input.current.click()}>Excel File Chunein</button>
      <input ref={input} type="file" accept=".xlsx,.csv" hidden onChange={choose} /></div>
    <div className="uploadbody">
      {state?.error && <div className="notice bad">{state.error}</div>}
      {state?.done && <div className="notice">{state.done}</div>}
      {plan && <>
        <p><b>{state.file}</b>: {plan.count} lines, {plan.added} naye product</p>
        {state.repeat && <div className="notice bad">Dhyaan dein: yeh file pehle upload ho chuki hai. Neeche "Pehle / Baad mein" stock dhyaan se jaanchein.</div>}
        {plan.errors.length > 0 ? <>
          <div className="notice bad">Kuch bhi save nahi hua. Excel mein ye galtiyan theek karke file dobara chunein.</div>
          <div className="tablewrap"><table><thead><tr><th>EXCEL ROW</th><th>GALTI</th></tr></thead><tbody>{plan.errors.map((e, i) => <tr key={i}><td>{e.line}</td><td>{e.message}</td></tr>)}</tbody></table></div>
        </> : <>
          <div className="tablewrap"><table><thead><tr><th>PRODUCT</th><th>PEHLE</th><th>BAAD MEIN</th></tr></thead><tbody>{plan.changes.map(c => <tr key={c.id}><td>{c.name}</td><td>{c.before} {c.unit}</td><td><b>{c.after} {c.unit}</b></td></tr>)}</tbody></table></div>
          {state.asking && <div className="reasonbox">
            <b>Kya aap is file ko vapas upload karna chahte hain?</b>
            <p>Jo product abhi bhi list mein hain, unka stock dobara badlega.</p>
            <label>Wajah likhein *<textarea rows="3" autoFocus value={state.reason || ""} onChange={e => setState({ ...state, reason: e.target.value })} placeholder="Jaise: galti se product delete ho gaye the" /></label>
          </div>}
          <div className="uploadfoot"><button className="btn secondary" onClick={() => setState(null)}>{state.asking ? "Nahi, Cancel" : "Cancel"}</button><button className="btn primary" disabled={state.asking && !state.reason?.trim()} onClick={apply}>{state.asking ? "Haan, Dobara Upload Karein" : "Stock Update Karein"}</button></div>
        </>}
      </>}
    </div>
  </div>;
}
