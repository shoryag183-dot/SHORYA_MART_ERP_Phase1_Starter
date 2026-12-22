// .xlsx (पहली शीट) और .csv को पंक्तियों में पढ़ता है, बिना किसी extra package के
async function unzip(buf) {
  const v = new DataView(buf), files = {};
  let end = buf.byteLength - 22;
  while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error("Yeh sahi .xlsx file nahi hai. Excel mein 'Save As' → 'Excel Workbook (.xlsx)' karein.");
  let p = v.getUint32(end + 16, true);
  for (let n = v.getUint16(end + 10, true); n > 0; n--) {
    const method = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), nameLen = v.getUint16(p + 28, true), local = v.getUint32(p + 42, true);
    const name = new TextDecoder().decode(new Uint8Array(buf, p + 46, nameLen));
    const start = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
    files[name] = async () => {
      const data = new Blob([new Uint8Array(buf, start, size)]);
      return method === 0 ? data.text() : new Response(data.stream().pipeThrough(new DecompressionStream("deflate-raw"))).text();
    };
    p += 46 + nameLen + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  return files;
}
const xml = async (files, name) => files[name] && new DOMParser().parseFromString(await files[name](), "application/xml");
const tags = (node, name) => Array.from(node.getElementsByTagNameNS("*", name));
const textOf = (node) => tags(node, "t").filter(t => t.parentNode.localName !== "rPh").map(t => t.textContent).join("");

async function readXlsx(buf) {
  const files = await unzip(buf);
  const book = await xml(files, "xl/workbook.xml"), rels = await xml(files, "xl/_rels/workbook.xml.rels");
  if (!book || !rels) throw new Error("Excel file padhi nahi ja saki.");
  const rid = tags(book, "sheet")[0].getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "id");
  const target = tags(rels, "Relationship").find(r => r.getAttribute("Id") === rid).getAttribute("Target");
  const sheet = await xml(files, target.startsWith("/") ? target.slice(1) : "xl/" + target);
  const ss = await xml(files, "xl/sharedStrings.xml");
  const shared = ss ? tags(ss, "si").map(textOf) : [];
  return tags(sheet, "row").map((row, i) => {
    const values = [];
    tags(row, "c").forEach((c, j) => {
      const letters = (c.getAttribute("r") || "").replace(/\d/g, "");
      const col = letters ? [...letters].reduce((a, ch) => a * 26 + ch.charCodeAt(0) - 64, 0) - 1 : j;
      const type = c.getAttribute("t"), v = tags(c, "v")[0]?.textContent ?? "";
      values[col] = type === "s" ? shared[Number(v)] : type === "inlineStr" ? textOf(c) : type === "str" || type === "e" || v === "" ? v : String(Number(Number(v).toPrecision(15)));
    });
    return { line: Number(row.getAttribute("r")) || i + 1, values: Array.from(values, x => String(x ?? "").trim()) };
  });
}
function readCsv(text) {
  const rows = []; let row = [], field = "", quoted = false;
  const end = () => { row.push(field.trim()); rows.push({ line: rows.length + 1, values: row }); row = []; field = ""; };
  text = text.replace(/^﻿/, "");
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c !== '"') field += c; else if (text[i + 1] === '"') { field += '"'; i++; } else quoted = false; }
    else if (c === '"' && field === "") quoted = true;
    else if (c === ",") { row.push(field.trim()); field = ""; }
    else if (c === "\n") end();
    else if (c !== "\r") field += c;
  }
  if (field || row.length) end();
  return rows;
}
export async function readSheet(file) {
  const buf = await file.arrayBuffer();
  const name = file.name.toLowerCase();
  let rows;
  if (name.endsWith(".xlsx")) rows = await readXlsx(buf);
  else if (name.endsWith(".csv")) rows = readCsv(new TextDecoder("utf-8", { fatal: true }).decode(buf));
  else throw new Error("Sirf .xlsx ya .csv file chalegi. Purani .xls file ko .xlsx mein 'Save As' karein.");
  const hash = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", buf)), b => b.toString(16).padStart(2, "0")).join("");
  return { rows: rows.filter(r => r.values.some(Boolean)), hash };
}
