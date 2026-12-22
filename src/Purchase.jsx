import React, { useState } from "react";
import ExcelUpload from "./ExcelUpload";
import Returns from "./Returns";

export default function Purchase({ products, save }) {
  const [tab, setTab] = useState("excel");
  return <>
    <div className="tabs">
      <button className={"btn " + (tab === "excel" ? "primary" : "secondary")} onClick={() => setTab("excel")}>Excel Upload</button>
      <button className={"btn " + (tab === "return" ? "primary" : "secondary")} onClick={() => setTab("return")}>Purchase Return</button>
    </div>
    {tab === "excel" ? <ExcelUpload type="purchase" products={products} save={save} /> : <Returns type="purchase" products={products} save={save} />}
  </>;
}
