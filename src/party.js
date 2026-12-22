// customer aur supplier ka data
export const keys = { customer: "sm_customers", supplier: "sm_suppliers" };
export const loadParties = kind => JSON.parse(localStorage.getItem(keys[kind]) || "[]");
export const saveParties = (kind, list) => localStorage.setItem(keys[kind], JSON.stringify(list));
export const blank = { name: "", mobile: "", address: "", gstin: "" };

const clean = s => String(s || "").trim().replace(/\s+/g, " ");
const same = (a, b) => clean(a).toLowerCase() === clean(b).toLowerCase();
export const tidy = d => ({ name: clean(d.name), mobile: String(d.mobile || "").replace(/[\s-]/g, ""), address: clean(d.address), gstin: clean(d.gstin).toUpperCase() });
export const problem = d => !d.name ? "Naam likhein" : d.mobile && !/^\+?\d{10,13}$/.test(d.mobile) ? "Mobile number 10 se 13 ank ka likhein" : "";

// same naam + same (ya khali) mobile = wahi vyakti; sirf khali jagah bharte hain
export function upsert(list, data) {
  const d = tidy(data);
  const old = list.find(x => same(x.name, d.name) && (!x.mobile || !d.mobile || x.mobile === d.mobile));
  if (old) {
    const merged = { ...old };
    Object.keys(blank).forEach(k => { if (!merged[k]) merged[k] = d[k]; });
    return { list: list.map(x => x.id === old.id ? merged : x), id: old.id, added: false };
  }
  const id = Math.max(Date.now(), ...list.map(x => x.id + 1)); // delete hua id dobara nahi milta
  return { list: [...list, { id, ...d }], id, added: true };
}

const ALIASES = {
  name: ["name", "customer name", "supplier name", "customer", "supplier", "naam", "नाम"],
  mobile: ["mobile", "mobile no", "mobile number", "phone", "phone no", "contact", "मोबाइल"],
  address: ["address", "pata", "पता"],
  gstin: ["gstin", "gst", "gst no", "gst number"],
};
export function importParties(kind, rows) {
  const [head, ...body] = rows;
  if (!head || !body.length) throw new Error("File khali hai.");
  const cols = head.values.map(h => Object.keys(ALIASES).find(f => ALIASES[f].includes(String(h).toLowerCase().replace(/[._*]+/g, " ").replace(/\s+/g, " ").trim())));
  if (!cols.includes("name")) throw new Error("'Name' column nahi mila.");
  let list = loadParties(kind), added = 0;
  const errors = [];
  body.forEach(({ line, values }) => {
    const d = tidy(Object.fromEntries(cols.map((f, i) => [f, values[i]]).filter(([f]) => f)));
    if (problem(d)) return errors.push(`Row ${line}: ${problem(d)}`);
    const r = upsert(list, d);
    list = r.list; added += r.added ? 1 : 0;
  });
  if (!errors.length) saveParties(kind, list);
  return { errors, added, old: body.length - added };
}
