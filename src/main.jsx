import React, { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { LayoutDashboard, Package, ShoppingCart, Truck, Users, Wallet, BarChart3, Settings, Search, Bell, Plus, Menu, X, Boxes, ScanBarcode, Sparkles, ArrowDownToLine, ArrowUpFromLine, IndianRupee, AlertTriangle } from "lucide-react";
import "./style.css";
import Parties from "./Parties";
import Rates from "./Rates";
import { salesSummary } from "./summary";
import Purchase from "./Purchase";
import Sales from "./Billing";
import VoiceBilling from "./VoiceBilling";

const seed = [
  {id:1,name:"Fortune Soyabean Oil",category:"Grocery",brand:"Fortune",unit:"LTR",buy:120,sell:145,qty:24,min:5,barcode:"890600"},
  {id:2,name:"Parle-G Biscuit",category:"Grocery",brand:"Parle",unit:"PCS",buy:4,sell:5,qty:120,min:20,barcode:"890100"},
  {id:3,name:"Lux Soap",category:"Cosmetics",brand:"Lux",unit:"PCS",buy:28,sell:35,qty:8,min:10,barcode:"890200"},
  {id:4,name:"Clinic Plus Shampoo",category:"Cosmetics",brand:"HUL",unit:"ML",buy:1.8,sell:2.5,qty:42,min:10,barcode:"890300"}
];
const nav = [
  ["Dashboard",LayoutDashboard],["Products & Inventory",Package],["Sales & Billing",ShoppingCart],["Purchase",Truck],["Customers",Users],["Suppliers",Boxes],["Accounts & Udhaar",Wallet],["Reports & Analytics",BarChart3],["Barcode & Printing",ScanBarcode],["AI Assistant",Sparkles],["Settings",Settings]
];
function App(){
  const [page,setPage]=useState("Dashboard"),[mobile,setMobile]=useState(false),[search,setSearch]=useState("");
  const [products,setProducts]=useState(()=>JSON.parse(localStorage.getItem("sm_products")||"null")||seed);
  const [modal,setModal]=useState(false),[form,setForm]=useState({name:"",category:"Grocery",brand:"",unit:"PCS",buy:"",sell:"",qty:"",min:"",barcode:""});
  const [notice,setNotice]=useState("");
  const save=(next)=>{setProducts(next);localStorage.setItem("sm_products",JSON.stringify(next));};
  const filtered=useMemo(()=>products.filter(p=>(p.name+" "+p.category+" "+p.brand+" "+p.barcode).toLowerCase().includes(search.toLowerCase())),[products,search]);
  const low=products.filter(p=>Number(p.qty)<=Number(p.min));
  const totalStock=products.reduce((a,p)=>a+Number(p.qty||0),0);
  const stockValue=products.reduce((a,p)=>a+Number(p.qty||0)*Number(p.buy||0),0);
  function addProduct(e){e.preventDefault();if(!form.name.trim())return;save([...products,{...form,id:Date.now(),buy:Number(form.buy)||0,sell:Number(form.sell)||0,qty:Number(form.qty)||0,min:Number(form.min)||0}]);setForm({name:"",category:"Grocery",brand:"",unit:"PCS",buy:"",sell:"",qty:"",min:"",barcode:""});setModal(false);setNotice("Product successfully add ho gaya.");setTimeout(()=>setNotice(""),2500);}
  const money=n=>"₹"+Number(n||0).toLocaleString("en-IN",{maximumFractionDigits:2});
  const today=salesSummary(products), peak=Math.max(1,...today.week.map(d=>d.amount));
  return <div className="app">
    <aside className={mobile?"sidebar open":"sidebar"}>
      <div className="brand"><div className="brandmark">SM</div><div><b>SHORYA MART</b><small>ERP MANAGEMENT</small></div><button className="close" onClick={()=>setMobile(false)}><X/></button></div>
      <div className="store"><span className="store-dot"></span><div><b>Main Store</b><small>Retail Business</small></div><span className="chev">⌄</span></div>
      <div className="navlabel">WORKSPACE</div>
      {nav.map(([label,Icon])=><button key={label} className={"navitem "+(page===label?"active":"")} onClick={()=>{setPage(label);setMobile(false)}}><Icon size={18}/><span>{label}</span>{label==="Products & Inventory"&&<em>{products.length}</em>}</button>)}
      <div className="sidebar-bottom"><div className="helpbox"><Sparkles size={18}/><b>Smart Business</b><p>Manage your store from one place.</p></div><div className="user"><div className="avatar">O</div><div><b>Owner Account</b><small>Administrator</small></div><Settings size={17}/></div></div>
    </aside>
    {mobile&&<div className="scrim" onClick={()=>setMobile(false)}></div>}
    <main className="main">
      <header className="topbar"><button className="hamb" onClick={()=>setMobile(true)}><Menu/></button><div className="crumb">Workspace <span>/</span> <b>{page}</b></div><div className="topactions"><div className="today">● System ready</div><button className="iconbtn"><Bell size={18}/><i/></button><div className="avatar">O</div></div></header>
      <section className="content">
        <div className="pagehead"><div><div className="eyebrow">SHORYA MART ERP / OVERVIEW</div><h1>{page}</h1><p>Welcome back! Here is your store's overview.</p></div><div className="headbuttons"><button className="btn secondary" onClick={()=>{setPage("Products & Inventory");setModal(true)}}><Plus size={17}/> Add Product</button><button className="btn primary" onClick={()=>setPage("Sales & Billing")}><ShoppingCart size={17}/> New Sale</button></div></div>
        {notice&&<div className="notice">{notice}</div>}
        {page==="Dashboard"&&<>
          <div className="stats">
            <Stat title="Today's Sales" value={money(today.sales)} note={`${today.bills} bill aaj (return ghata kar)`} icon={IndianRupee} tone="blue"/>
            <Stat title="Gross Profit" value={money(today.profit)} note="Aaj ka, purchase rate ke hisaab se" icon={BarChart3} tone="green"/>
            <Stat title="Total Products" value={products.length} note="Products in catalogue" icon={Package} tone="violet"/>
            <Stat title="Available Stock" value={totalStock.toLocaleString("en-IN")} note="Total units across products" icon={Boxes} tone="orange"/>
          </div>
          <div className="dashgrid"><div className="panel"><div className="panelhead"><div><h3>Business Snapshot</h3><p>Quick view of your inventory position</p></div><span className="pill">Live local data</span></div><div className="snapshot"><div><small>Stock purchase value</small><b>{money(stockValue)}</b></div><div><small>Low stock items</small><b className="warntext">{low.length}</b></div><div><small>Categories</small><b>{new Set(products.map(p=>p.category)).size}</b></div></div><b className="weektitle">Pichhle 7 din ki sales</b><div className="week">{today.week.map(d=><div key={d.label}><small>{money(d.amount)}</small><div className="bar" style={{height:Math.max(0,d.amount)/peak*85}}></div><span>{d.label}</span></div>)}</div></div>
          <div className="panel"><div className="panelhead"><div><h3>Stock Alerts</h3><p>Products at or below minimum level</p></div><AlertTriangle size={19} className="warntext"/></div>{low.length?low.slice(0,5).map(p=><div className="alertrow" key={p.id}><div className="prodicon"><Package size={17}/></div><div className="alertname"><b>{p.name}</b><small>{p.category}</small></div><strong className="warntext">{p.qty} {p.unit}</strong></div>):<div className="empty"> <span className="check">✓</span><b>All stock levels look good</b><small>No low-stock products right now.</small></div>}</div></div>
          <div className="panel tablepanel"><div className="panelhead"><div><h3>Recently Added Products</h3><p>Your product catalogue</p></div><button className="textbtn" onClick={()=>setPage("Products & Inventory")}>View all →</button></div><ProductTable products={products.slice(-4).reverse()} money={money}/></div>
        </>}
        {page==="Products & Inventory"&&<Rates products={products} save={save}/>}
        {page==="Products & Inventory"&&<div className="panel tablepanel"><div className="panelhead"><div><h3>Product Catalogue</h3><p>Manage product details, pricing and stock levels</p></div><button className="btn primary" onClick={()=>setModal(true)}><Plus size={17}/> Add Product</button></div><div className="toolbar"><div className="search"><Search size={17}/><input placeholder="Search name, brand or barcode..." value={search} onChange={e=>setSearch(e.target.value)}/></div><span className="muted">{filtered.length} products</span></div><ProductTable products={filtered} money={money} onDelete={id=>save(products.filter(p=>p.id!==id))}/></div>}
        {page==="Purchase"&&<Purchase products={products} save={save}/>}
        {page==="Sales & Billing"&&<Sales products={products} save={save}/>}
        {page==="Customers"&&<Parties key="customer" kind="customer" products={products}/>}
        {page==="Suppliers"&&<Parties key="supplier" kind="supplier" products={products}/>}
        {page==="AI Assistant"&&<VoiceBilling products={products} save={save}/>}
        {!["Dashboard","Products & Inventory","Purchase","Sales & Billing","Customers","Suppliers","AI Assistant"].includes(page)&&<div className="panel coming"><div className="comingicon"><Sparkles size={28}/></div><h2>{page}</h2><p>This module is planned in the SHORYA MART ERP roadmap. The foundation is being built phase by phase.</p><span className="pill">Development roadmap</span></div>}
        <footer>© 2026 SHORYA MART ERP <span>Built for smarter retail management</span></footer>
      </section>
    </main>
    {modal&&<div className="modalback" onMouseDown={e=>e.target===e.currentTarget&&setModal(false)}><form className="modal" onSubmit={addProduct}><div className="modalhead"><div><h2>Add New Product</h2><p>Enter product and opening stock details</p></div><button type="button" className="iconbtn" onClick={()=>setModal(false)}><X/></button></div><label>Product Name *<input required autoFocus value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="e.g. Fortune Soyabean Oil"/></label><div className="formgrid"><label>Category<select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}><option>Grocery</option><option>Cosmetics</option><option>Other</option></select></label><label>Brand<input value={form.brand} onChange={e=>setForm({...form,brand:e.target.value})} placeholder="Brand name"/></label><label>Unit<select value={form.unit} onChange={e=>setForm({...form,unit:e.target.value})}>{["PCS","BOX","KG","GM","LTR","ML"].map(x=><option key={x}>{x}</option>)}</select></label><label>Barcode<input value={form.barcode} onChange={e=>setForm({...form,barcode:e.target.value})} placeholder="Barcode number"/></label><label>Purchase Rate (₹)<input type="number" min="0" step="0.01" value={form.buy} onChange={e=>setForm({...form,buy:e.target.value})}/></label><label>Selling Rate (₹)<input type="number" min="0" step="0.01" value={form.sell} onChange={e=>setForm({...form,sell:e.target.value})}/></label><label>Opening Stock<input type="number" min="0" step="0.01" value={form.qty} onChange={e=>setForm({...form,qty:e.target.value})}/></label><label>Minimum Stock<input type="number" min="0" step="0.01" value={form.min} onChange={e=>setForm({...form,min:e.target.value})}/></label></div><div className="modalfoot"><button type="button" className="btn secondary" onClick={()=>setModal(false)}>Cancel</button><button className="btn primary" type="submit"><Plus size={17}/> Save Product</button></div></form></div>}
  </div>
}
function Stat({title,value,note,icon:Icon,tone}){return <div className="stat"><div className={"staticon "+tone}><Icon size={19}/></div><small>{title}</small><strong>{value}</strong><span>{note}</span></div>}
function ProductTable({products,money,onDelete}){return <div className="tablewrap"><table><thead><tr><th>PRODUCT</th><th>CATEGORY</th><th>BUY RATE</th><th>SELL RATE</th><th>STOCK</th><th>STATUS</th>{onDelete&&<th></th>}</tr></thead><tbody>{products.length?products.map(p=><tr key={p.id}><td><div className="productcell"><div className="prodicon"><Package size={17}/></div><div><b>{p.name}</b><small>{p.brand||"No brand"} · {p.unit}</small></div></div></td><td>{p.category}</td><td>{money(p.buy)}</td><td>{money(p.sell)}</td><td><b>{p.qty} {p.unit}</b></td><td><span className={"status "+(Number(p.qty)<=Number(p.min)?"low":"good")}>{Number(p.qty)<=Number(p.min)?"Low stock":"In stock"}</span></td>{onDelete&&<td><button className="delete" onClick={()=>onDelete(p.id)}>Delete</button></td>}</tr>):<tr><td colSpan="7" className="noresults">No products found. Add your first product.</td></tr>}</tbody></table></div>}
createRoot(document.getElementById("root")).render(<App/>);