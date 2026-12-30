import { useEffect, useState } from 'react'
import { BrowserRouter, Link, Navigate, Route, Routes, useNavigate, useParams } from 'react-router-dom'
import { ArrowRight, CalendarDays, CalendarRange, ChevronRight, Clock3, Eye, EyeOff, LayoutDashboard, LogOut, MapPin, Menu as MenuIcon, Navigation, Plus, Save, Search, ShieldCheck, Store, Sun, Trash2, UserRound, Utensils, UtensilsCrossed, X } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { supabase } from './lib/supabase'

type Mess = { id:string; name:string; address:string; area:string; contact_number?:string; latitude?:number; longitude?:number; is_active:boolean }
type MenuRow = { id:string; mess_id:string; menu_date:string; meal_type:'lunch'|'dinner'; is_published:boolean; published_at?:string | null; updated_at:string; bhaji_1?:string|null; bhaji_2?:string|null; dal_name?:string|null; available_from?:string|null; available_until?:string|null; special_note?:string|null; special_menu_visible?:boolean }
type AdminMenuQueryRow = { id:string; mess_id:string; menu_date:string; meal_type:'lunch'|'dinner'; is_published:boolean; special_menu_visible:boolean; special_note:string|null; messes:{name:string}|{name:string}[]|null; menu_items:{item_name_snapshot:string;price_snapshot:number}[] }
type AdminSpecialMenu = { id:string; messId:string; messName:string; date:string; meal:'lunch'|'dinner'; isPublished:boolean; isVisible:boolean; name:string; reason:string|null }

const todayKolkata = () => new Intl.DateTimeFormat('en-CA', { timeZone:'Asia/Kolkata', year:'numeric', month:'2-digit', day:'2-digit' }).format(new Date()).replaceAll('/','-')
const demoSpecialMenuKey = (messId:string,date:string,meal:'lunch'|'dinner') => `messfinder.demo.special-menu.${messId}.${date}.${meal}`

const exactIstDateTime = (value?:string|null) => {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return new Intl.DateTimeFormat('en-IN',{
    timeZone:'Asia/Kolkata',
    day:'2-digit',
    month:'long',
    year:'numeric',
    hour:'2-digit',
    minute:'2-digit',
    hour12:true,
  }).format(date)
}

const relativeIstTime = (value?:string|null) => {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  const now = Date.now()
  const diffMinutes = Math.max(0, Math.floor((now-date.getTime())/60000))
  if (diffMinutes < 1) return 'Updated just now'
  if (diffMinutes < 60) return `Updated ${diffMinutes} minute${diffMinutes===1?'':'s'} ago`

  const time = new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',hour12:true}).format(date)
  const today = new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()).replaceAll('/','-')
  const yesterdayDate = new Date(`${today}T12:00:00+05:30`)
  yesterdayDate.setDate(yesterdayDate.getDate()-1)
  const yesterday = new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(yesterdayDate).replaceAll('/','-')
  const menuDay = new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(date).replaceAll('/','-')
  if (menuDay===today) return `Updated today at ${time}`
  if (menuDay===yesterday) return `Updated yesterday at ${time}`
  return `Updated ${new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',day:'2-digit',month:'short',year:'numeric'}).format(date)} at ${time}`
}

type DemoMenu = {
  messId:string
  lunch:{item_name_snapshot:string;price_snapshot:number}[]
  dinner:{item_name_snapshot:string;price_snapshot:number}[]
  updated:string
  bhaji1?:string
  bhaji2?:string
  dal?:string
  specialNote?:string
}

const demoMesses: Mess[] = [
  {id:'annapurna',name:'Annapurna Mess',address:'Near College Gate, Main Road',area:'North Campus',contact_number:'+91 98765 11001',latitude:19.0760,longitude:72.8777,is_active:true},
  {id:'campus-kitchen',name:'Campus Kitchen',address:'Opposite Student Plaza, University Road',area:'Central Campus',contact_number:'+91 98765 11002',latitude:19.0753,longitude:72.8791,is_active:true},
  {id:'green-leaf',name:'Green Leaf Mess',address:'Behind Library Block, South Lane',area:'South Campus',contact_number:'+91 98765 11003',latitude:19.0738,longitude:72.8758,is_active:true},
  {id:'south-bite',name:'South Bite',address:'Food Court, Academic Complex',area:'Tech Campus',contact_number:'+91 98765 11004',latitude:19.0772,longitude:72.8810,is_active:true},
  {id:'daily-tiffin',name:'The Daily Tiffin',address:'Hostel Circle, West Side Road',area:'West Campus',contact_number:'+91 98765 11005',latitude:19.0781,longitude:72.8739,is_active:true},
]

const demoMenus: Record<string,DemoMenu> = {
  annapurna:{messId:'annapurna',updated:'8:10 AM',bhaji1:'Aloo matar',bhaji2:'Seasonal bhaji',dal:'Dal tadka',specialNote:'Sunday special',lunch:[{item_name_snapshot:'Rice Plate',price_snapshot:80},{item_name_snapshot:'Chapati Bhaji Plate',price_snapshot:35},{item_name_snapshot:'Special Sunday Menu',price_snapshot:120},{item_name_snapshot:'Extra Chapati',price_snapshot:7},{item_name_snapshot:'Extra Rice',price_snapshot:20}],dinner:[{item_name_snapshot:'Rice Plate',price_snapshot:85},{item_name_snapshot:'Chapati Bhaji Plate',price_snapshot:40},{item_name_snapshot:'Special Veg Thali',price_snapshot:130},{item_name_snapshot:'Extra Chapati',price_snapshot:7},{item_name_snapshot:'Extra Rice',price_snapshot:20}]},
  'campus-kitchen':{messId:'campus-kitchen',updated:'12:35 PM',bhaji1:'Rajma',bhaji2:'Mixed salad',dal:'Dal fry',specialNote:'Weekend chef special',lunch:[{item_name_snapshot:'Rice',price_snapshot:30},{item_name_snapshot:'Rajma',price_snapshot:50},{item_name_snapshot:'Chapati',price_snapshot:10},{item_name_snapshot:'Mixed Salad',price_snapshot:25}],dinner:[{item_name_snapshot:'Roti',price_snapshot:12},{item_name_snapshot:'Kadai Paneer',price_snapshot:65},{item_name_snapshot:'Dal Fry',price_snapshot:45}]},
  'green-leaf':{messId:'green-leaf',updated:'11:45 AM',bhaji1:'Seasonal vegetable',bhaji2:'Curd',dal:'Dal palak',specialNote:'Seasonal chef special',lunch:[{item_name_snapshot:'Steam Rice',price_snapshot:35},{item_name_snapshot:'Dal Palak',price_snapshot:45},{item_name_snapshot:'Seasonal Vegetable',price_snapshot:40},{item_name_snapshot:'Curd',price_snapshot:20}],dinner:[{item_name_snapshot:'Phulka',price_snapshot:8},{item_name_snapshot:'Chole Masala',price_snapshot:50},{item_name_snapshot:'Jeera Rice',price_snapshot:45}]},
  'south-bite':{messId:'south-bite',updated:'7:55 AM',bhaji1:'Poriyal',bhaji2:'Papad',dal:'Sambar',specialNote:'House special',lunch:[{item_name_snapshot:'Ghee Rice',price_snapshot:55},{item_name_snapshot:'Sambar',price_snapshot:35},{item_name_snapshot:'Poriyal',price_snapshot:30},{item_name_snapshot:'Papad',price_snapshot:8}],dinner:[{item_name_snapshot:'Set Dosa',price_snapshot:50},{item_name_snapshot:'Tomato Uttapam',price_snapshot:45},{item_name_snapshot:'Vada',price_snapshot:25}]},
  'daily-tiffin':{messId:'daily-tiffin',updated:'1:20 PM',bhaji1:'Chole',bhaji2:'Seasonal bhaji',dal:'Dal tadka',specialNote:'Chef special of the day',lunch:[{item_name_snapshot:'Tawa Roti',price_snapshot:10},{item_name_snapshot:'Chole',price_snapshot:45},{item_name_snapshot:'Jeera Rice',price_snapshot:40},{item_name_snapshot:'Kheer',price_snapshot:35}],dinner:[{item_name_snapshot:'Roti',price_snapshot:10},{item_name_snapshot:'Veg Pulao',price_snapshot:60},{item_name_snapshot:'Dal Makhani',price_snapshot:55}]},
}

function completeDemoMenu(menu:DemoMenu,meal:'lunch'|'dinner'){
  const items=menu[meal]
  const featured=[
    {pattern:/rice plate/i,item:{item_name_snapshot:'Rice Plate',price_snapshot:80}},
    {pattern:/chapati.*bhaji.*plate|bhaji.*plate/i,item:{item_name_snapshot:'Chapati Bhaji Plate',price_snapshot:35}},
    {pattern:/special/i,item:{item_name_snapshot:'Special Menu',price_snapshot:120}},
  ]
  return [
    ...featured.map(entry=>items.find(item=>entry.pattern.test(item.item_name_snapshot))||entry.item),
    ...items.filter(item=>!featured.some(entry=>entry.pattern.test(item.item_name_snapshot))),
  ]
}

function Navbar() {
  const [open,setOpen]=useState(false)
  return <header className="site-header">
    <nav className="container-page navbar">
      <Link to="/" className="brand"><span className="brand-mark"><UtensilsCrossed size={18}/></span><span>Mess<span>Finder</span></span></Link>
      <div className="desktop-nav">
        <Link className="nav-link" to="/">Home</Link>
        <Link className="nav-link" to="/explore">Explore messes</Link>
        <Link className="nav-link" to="/about">About</Link>
        <Link to="/owner/login" className="owner-login-link"><UserRound size={16}/>Owner login</Link>
      </div>
      <button className="mobile-menu" aria-label={open?'Close menu':'Open menu'} onClick={()=>setOpen(!open)}>{open?<X/>:<MenuIcon/>}</button>
    </nav>
    {open&&<div className="mobile-nav"><Link to="/" onClick={()=>setOpen(false)}>Home</Link><Link to="/explore" onClick={()=>setOpen(false)}>Explore messes</Link><Link to="/about" onClick={()=>setOpen(false)}>About</Link><Link to="/owner/login" onClick={()=>setOpen(false)}>Owner login</Link></div>}
  </header>
}

function Footer(){return <footer className="site-footer"><div className="container-page footer-inner"><div><Link to="/" className="footer-brand"><span className="brand-mark"><UtensilsCrossed size={16}/></span>MessFinder</Link><p>Everyday food, made easier to find.</p></div><nav><Link to="/explore">Explore messes</Link><Link to="/about">About</Link><Link to="/owner/login">Owner login</Link></nav><span>© {new Date().getFullYear()} MessFinder</span></div></footer>}

function SetupBanner(){return null}

function PageShell({children}:{children:React.ReactNode}){return <><Navbar/><SetupBanner/><main>{children}</main><Footer/><nav className="student-bottom-nav" aria-label="Student navigation"><Link to="/"><Sun size={20}/><span>Home</span></Link><Link to="/explore"><Search size={20}/><span>Explore</span></Link><Link to="/about"><Utensils size={20}/><span>About</span></Link><Link to="/owner/login"><UserRound size={20}/><span>Owner</span></Link></nav></>}

function useMesses(){
  const [messes,setMesses]=useState<Mess[]>([])
  const [loading,setLoading]=useState(true)
  const [error,setError]=useState('')
  useEffect(()=>{
    if(!supabase){setMesses(demoMesses);setLoading(false);return}
    let cancelled=false
    async function loadMesses(){
      try{
        const{data,error:queryError}=await supabase!.from('messes').select('*').eq('is_active',true).order('name')
        if(queryError)throw new Error(queryError.message)
        if(!cancelled)setMesses((data||[]) as Mess[])
      }catch(loadError){
        if(!cancelled)setError(loadError instanceof Error?loadError.message:'Unable to load messes.')
      }finally{
        if(!cancelled)setLoading(false)
      }
    }
    void loadMesses()
    return ()=>{cancelled=true}
  },[])
  return {messes,loading,error}
}

function MessCard({mess}:{mess:Mess}){
  const mapUrl=mess.latitude&&mess.longitude?`https://www.google.com/maps/dir/?api=1&destination=${mess.latitude},${mess.longitude}`:`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mess.address)}`
  const hour=Number(new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Kolkata',hour:'numeric',hour12:false}).format(new Date()))
  const activeMeal: 'lunch'|'dinner'=hour<16?'lunch':'dinner'
  const [currentMenu,setCurrentMenu]=useState<MenuRow|null>(null)
  const [menuItems,setMenuItems]=useState<{item_name_snapshot:string;price_snapshot:number}[]>([])
  useEffect(()=>{
    if (!supabase) return
    supabase.from('menus').select('id,mess_id,menu_date,meal_type,is_published,special_menu_visible,published_at,updated_at,bhaji_1,bhaji_2,dal_name,available_from,available_until,special_note')
      .eq('mess_id',mess.id).eq('menu_date',todayKolkata()).eq('meal_type',activeMeal).eq('is_published',true).maybeSingle()
      .then(async({data})=>{
        const menu=(data||null) as MenuRow|null
        setCurrentMenu(menu)
        if(!menu){setMenuItems([]);return}
        const {data:items}=await supabase!.from('menu_items')
          .select('item_name_snapshot,price_snapshot')
          .eq('menu_id',menu.id).order('display_order')
        setMenuItems((items||[]) as {item_name_snapshot:string;price_snapshot:number}[])
      })
  },[mess.id,activeMeal])
  const demo = demoMenus[mess.id]
  const preview = supabase?menuItems:(demo?completeDemoMenu(demo,activeMeal):[])
  const details:Pick<MenuRow,'bhaji_1'|'bhaji_2'|'dal_name'|'available_from'|'available_until'|'special_note'>|null=
    currentMenu||(!supabase&&demo?{bhaji_1:demo.bhaji1,bhaji_2:demo.bhaji2,dal_name:demo.dal,special_note:demo.specialNote}:null)
  const ricePlate=preview.find(item=>/rice plate/i.test(item.item_name_snapshot))
  const chapatiPlate=preview.find(item=>/chapati.*bhaji.*plate|bhaji.*plate/i.test(item.item_name_snapshot))
  const specialMenuVisible=supabase
    ?currentMenu?.special_menu_visible===true
    :localStorage.getItem(demoSpecialMenuKey(mess.id,todayKolkata(),activeMeal))==='true'
  const specialMenu=specialMenuVisible?preview.find(item=>/special/i.test(item.item_name_snapshot)):undefined
  const currentMinutes=Number(new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date()).replace(':',''))
  const start=details?.available_from?Number(details.available_from.slice(0,5).replace(':','')):null
  const end=details?.available_until?Number(details.available_until.slice(0,5).replace(':','')):null
  const withinHours=start!==null&&end!==null&&(start<=end?currentMinutes>=start&&currentMinutes<=end:currentMinutes>=start||currentMinutes<=end)
  const openLabel=start!==null&&end!==null?(withinHours?'Open now':'Closed now'):'Hours not set'
  const riceContents=[
    'Chapati',
    details?.bhaji_1||'Bhaji 1',
    details?.bhaji_2||'Bhaji 2',
    details?.dal_name||'Dal',
    'Rice',
  ]
  return <article className="student-mess-card card">
    <div className="student-card-top"><div><span className="stall-kicker">{mess.area}</span><h3>{mess.name}</h3></div><span className={`student-open-badge ${openLabel==='Closed now'||openLabel==='Hours not set'?'closed':''}`}>{openLabel}</span></div>
    <div className="student-location-card"><span className="student-location-label">Location</span><a className="student-card-location" href={mapUrl} target="_blank" rel="noreferrer"><MapPin size={16}/><span>{mess.address}</span><Navigation size={15}/></a></div>
    <div className="student-menu-heading"><div><Sun size={16}/><h4>Today’s {activeMeal}</h4></div><span>{currentMenu?.published_at?relativeIstTime(currentMenu.published_at):'Menu details'}</span></div>
    <div className="student-card-menu">
      <div className="student-rice-plate"><div className="student-rice-title"><b>Rice Plate</b>{ricePlate?<strong>₹{Number(ricePlate.price_snapshot).toFixed(0)}</strong>:<span>Not listed</span>}</div><p>{ricePlate?riceContents.join(' · '):preview.length?'Not offered today':'Menu not published'}</p></div>
      <div className="student-rice-plate student-chapati-plate"><div className="student-rice-title"><b>Chapati Bhaji Plate</b>{chapatiPlate?<strong>₹{Number(chapatiPlate.price_snapshot).toFixed(0)}</strong>:<span>Not listed</span>}</div><p>{chapatiPlate?`Chapati · ${details?.bhaji_1||'Bhaji'}`:preview.length?'Not offered today':'Menu not published'}</p></div>
      {specialMenu&&<div className="student-special-menu"><div className="student-rice-title"><span>Special menu</span><strong>₹{Number(specialMenu.price_snapshot).toFixed(0)}</strong></div><b>{specialMenu.item_name_snapshot}</b><p>{details?.special_note||'Reason not specified'}</p></div>}
      {preview.length===0&&<p className="student-menu-empty">Today's menu has not been updated yet.</p>}
    </div>
    {details?.available_from&&details.available_until&&<p className="student-available-time"><Clock3 size={13}/>Served {details.available_from.slice(0,5)}–{details.available_until.slice(0,5)} IST</p>}
    <Link to={`/mess/${mess.id}`} className="btn btn-primary student-view-menu">View full menu <ArrowRight size={17}/></Link>
  </article>
}

function Home(){
  const {messes,loading,error}=useMesses();const [search,setSearch]=useState('')
  const navigate=useNavigate()
  const filtered=messes.filter(m=>`${m.name} ${m.area}`.toLowerCase().includes(search.toLowerCase()))
  const hour=Number(new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Kolkata',hour:'numeric',hour12:false}).format(new Date()))
  const sun={label:hour<11?'Good morning':hour<16?'Good afternoon':'Good evening',name:hour<16?'Lunch':'Dinner'}
  return <PageShell><section className="home-hero"><div className="hero-sun" aria-hidden="true"><div className="hero-sun-disc"><Sun size={28}/></div><span className="sun-line"/></div><div className="container-page hero-content">
    <div className="sun-greeting"><span>{sun.label}</span><b>{sun.name} is served nearby</b></div>
    <h1>Find your everyday<br/><em>food nearby.</em></h1>
    <p>Explore nearby messes, check today’s menus and compare individual food prices before you visit.</p>
    <div className="hero-search card"><Search size={20}/><input value={search} onChange={e=>setSearch(e.target.value)} onKeyDown={e=>e.key==='Enter'&&navigate('/explore'+(search?`?q=${encodeURIComponent(search)}`:''))} placeholder="Search mess name or area"/><button className="btn btn-primary" onClick={()=>navigate('/explore'+(search?`?q=${encodeURIComponent(search)}`:''))}>Explore messes</button></div>
    <div className="day-timeline"><span className={hour<16?'active':''}><b>Daytime</b><small>Lunch</small></span><i/><span className={hour>=16?'active':''}><b>Evening</b><small>Dinner</small></span></div>
  </div></section>
  <section className="container-page" style={{paddingTop:64}}><div style={{display:'flex',justifyContent:'space-between',alignItems:'end',marginBottom:22}}><div><p className="muted" style={{margin:'0 0 6px',fontWeight:700}}>Near you</p><h2 style={{margin:0,fontSize:30}}>Explore Messes</h2></div><Link to="/explore" style={{color:'#5a3828',fontWeight:800,textDecoration:'none',display:'flex',alignItems:'center',gap:5}}>View all <ChevronRight size={17}/></Link></div>
  {loading?<p className="muted">Loading messes…</p>:error?<div className="card" style={{padding:28,textAlign:'center'}}><b>Unable to load messes</b><p className="muted">{error}</p></div>:filtered.length?<div className="stall-grid">{filtered.slice(0,6).map(m=> <MessCard key={m.id} mess={m}/>)}</div>:<div className="card" style={{padding:44,textAlign:'center'}}><b>{messes.length?'No matching messes found':'No active messes yet'}</b><p className="muted">{messes.length?'Try another name or area.':'Messes will appear here once they are added and activated.'}</p></div>}</section></PageShell>
}

function Explore(){
  const {messes,loading,error}=useMesses();const params=new URLSearchParams(window.location.search);const [name,setName]=useState(params.get('q')||'');const [area,setArea]=useState('')
  const filtered=messes.filter(m=>m.name.toLowerCase().includes(name.toLowerCase())&&m.area.toLowerCase().includes(area.toLowerCase())).sort((a,b)=>a.name.localeCompare(b.name))
  return <PageShell><div className="container-page explore-page"><div className="page-heading"><div><p>Find food near you</p><h1>Explore messes</h1></div><span>{filtered.length} {filtered.length===1?'place':'places'}</span></div><div className="explore-search card"><label><Search size={18}/><input value={name} onChange={e=>setName(e.target.value)} placeholder="Search mess name"/></label><label><MapPin size={18}/><input value={area} onChange={e=>setArea(e.target.value)} placeholder="Search area"/></label><button onClick={()=>{setName('');setArea('')}}>Clear</button></div>
  {loading?<p className="muted">Loading messes…</p>:error?<div className="card" style={{padding:28,textAlign:'center'}}><h3>Unable to load messes</h3><p className="muted">{error}</p></div>:filtered.length?<div className="stall-grid">{filtered.map(m=><MessCard key={m.id} mess={m}/>)}</div>:<div className="card" style={{padding:44,textAlign:'center'}}><Search size={28} className="muted"/><h3>{messes.length?'No messes found':'No active messes yet'}</h3><p className="muted">{messes.length?'Try changing your name or area search.':'Messes will appear here once they are added and activated.'}</p></div>}</div></PageShell>
}

function MenuSections({items,messId,bhaji1,bhaji2,dalName,specialNote,availableFrom,availableUntil}:{items:{item_name_snapshot:string;price_snapshot:number}[];messId:string;bhaji1?:string|null;bhaji2?:string|null;dalName?:string|null;specialNote?:string|null;availableFrom?:string|null;availableUntil?:string|null}){
  const ricePlate=items.find(item=>/rice plate/i.test(item.item_name_snapshot))
  const chapatiPlate=items.find(item=>/chapati.*bhaji.*plate|bhaji.*plate/i.test(item.item_name_snapshot))
  const special=items.find(item=>/special/i.test(item.item_name_snapshot))
  const extras=items.filter(item=>/extra/i.test(item.item_name_snapshot)||/(chapati|rice)$/i.test(item.item_name_snapshot))
  const recognized=items.filter(item=>item===ricePlate||item===chapatiPlate||item===special||extras.includes(item))
  const other=items.filter(item=>!recognized.includes(item))

  const riceItems=[
    'Chapati',
    bhaji1||'Bhaji 1',
    bhaji2||'Bhaji 2',
    dalName||'Dal',
    'Rice',
  ]
  const chapatiItems=messId==='annapurna'
    ?['Chapati','Bhaji']
    :['Chapati','Vegetable bhaji']

  if(!ricePlate&&!chapatiPlate&&!special&&!extras.length&&other.length){
    return <div className="plain-menu-list">{other.map((item,index)=><div key={`${item.item_name_snapshot}-${index}`}><span>{item.item_name_snapshot}</span><strong>₹{Number(item.price_snapshot).toFixed(0)}</strong></div>)}</div>
  }

  return <div className="menu-sections">
    {(availableFrom||availableUntil)&&<div className="menu-availability"><Clock3 size={14}/><span>Available {availableFrom||''}{availableUntil?` – ${availableUntil}`:''} IST</span></div>}
    {(ricePlate||chapatiPlate||special)&&<div className="plate-grid">
      {ricePlate&&<article className="plate-card"><div className="plate-card-head"><span>Popular plate</span><b>₹{Number(ricePlate.price_snapshot).toFixed(0)}</b></div><h3>Rice Plate</h3><ul>{riceItems.map(name=><li key={name}>{name}</li>)}</ul></article>}
      {chapatiPlate&&<article className="plate-card"><div className="plate-card-head"><span>Quick plate</span><b>₹{Number(chapatiPlate.price_snapshot).toFixed(0)}</b></div><h3>Chapati Bhaji Plate</h3><ul>{chapatiItems.map(name=><li key={name}>{name}</li>)}</ul></article>}
      {special&&<article className="plate-card plate-special"><div className="plate-card-head"><span>Special occasion</span><b>₹{Number(special.price_snapshot).toFixed(0)}</b></div><h3>{special.item_name_snapshot}</h3><p>{specialNote||"Ask for today’s festive selection"}</p></article>}
    </div>}
    {extras.length>0&&<section className="extras-card"><div className="extras-head"><h3>Extras</h3><span>À la carte</span></div><div className="extras-grid">{extras.map((item,index)=><div key={`${item.item_name_snapshot}-${index}`}><span>{item.item_name_snapshot.replace(/^Extra\s+/i,'')}</span><strong>₹{Number(item.price_snapshot).toFixed(0)}</strong></div>)}</div></section>}
    {other.length>0&&<section className="extras-card"><div className="extras-head"><h3>More items</h3></div><div className="extras-grid">{other.map((item,index)=><div key={`${item.item_name_snapshot}-${index}`}><span>{item.item_name_snapshot}</span><strong>₹{Number(item.price_snapshot).toFixed(0)}</strong></div>)}</div></section>}
  </div>
}

function MessDetail(){
  const {id}=useParams();const hour=Number(new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Kolkata',hour:'numeric',hour12:false}).format(new Date()));const defaultMeal:'lunch'|'dinner'=hour<16?'lunch':'dinner';const [mess,setMess]=useState<Mess|null>(null);const [tab,setTab]=useState<'lunch'|'dinner'>(defaultMeal);const [items,setItems]=useState<{item_name_snapshot:string;price_snapshot:number}[]>([]);const [menuStatus,setMenuStatus]=useState<MenuRow|null>(null);const [loading,setLoading]=useState(true)
  useEffect(()=>{if(!id){setLoading(false);return}if(!supabase){const demo=demoMesses.find(m=>m.id===id)||null;const demoMenu=demoMenus[id];setMess(demo);setMenuStatus(demo?{id:`demo-${id}-${tab}`,mess_id:id,menu_date:todayKolkata(),meal_type:tab,is_published:true,published_at:null,updated_at:'',bhaji_1:demoMenu?.bhaji1||null,bhaji_2:demoMenu?.bhaji2||null,dal_name:demoMenu?.dal||null,special_note:demoMenu?.specialNote||null,special_menu_visible:localStorage.getItem(demoSpecialMenuKey(id,todayKolkata(),tab))==='true'}:null);setItems(demo&&demoMenu?completeDemoMenu(demoMenu,tab):[]);setLoading(false);return}Promise.all([
    supabase.from('messes').select('*').eq('id',id).eq('is_active',true).maybeSingle(),
    supabase.from('menus').select('*').eq('mess_id',id).eq('menu_date',todayKolkata()).eq('meal_type',tab).eq('is_published',true).maybeSingle()
  ]).then(async ([messResult,menuResult])=>{setMess((messResult.data||null) as Mess|null);const menu=menuResult.data as MenuRow|null;setMenuStatus(menu);if(menu){const {data}=await supabase!.from('menu_items').select('item_name_snapshot,price_snapshot').eq('menu_id',menu.id).order('display_order');setItems((data||[]) as {item_name_snapshot:string;price_snapshot:number}[])}else setItems([]);setLoading(false)} )},[id,tab])
  const mapUrl=mess?.latitude&&mess?.longitude?`https://www.google.com/maps/dir/?api=1&destination=${mess.latitude},${mess.longitude}`:`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mess?.address||'')}`
  const visibleItems=items.filter(item=>menuStatus?.special_menu_visible===true||!/special/i.test(item.item_name_snapshot))
  return <PageShell><div className="container-page" style={{padding:'44px 0'}}>{loading?<p className="muted">Loading menu…</p>:!mess?<div className="card" style={{padding:50,textAlign:'center'}}><h2>Mess unavailable</h2><p className="muted">This mess is inactive or does not exist.</p></div>:<>
    <div style={{display:'flex',justifyContent:'space-between',alignItems:'start',gap:20,marginBottom:30}}><div><p className="muted" style={{margin:'0 0 6px'}}>{mess.area}</p><h1 style={{margin:'0 0 10px',fontSize:42}}>{mess.name}</h1><p style={{margin:0,maxWidth:650,color:'#657069',display:'flex',gap:8,alignItems:'center'}}><MapPin size={17}/>{mess.address}</p>{mess.contact_number&&<p className="muted" style={{margin:'8px 0'}}>Contact: {mess.contact_number}</p>}</div><a href={mapUrl} target="_blank" rel="noreferrer" className="btn btn-secondary" style={{textDecoration:'none',flexShrink:0}}><MapPin size={17}/>Get Directions</a></div>
    <div className="card" style={{padding:12,display:'flex',gap:6,marginBottom:18}}>{(['lunch','dinner'] as const).map(meal=><button key={meal} onClick={()=>setTab(meal)} className="btn" style={{flex:1,border:tab===meal?'1px solid #dcc9b5':'1px solid transparent',background:tab===meal?'#f3e8da':'transparent',color:tab===meal?'#5a3828':'#81766f',textTransform:'capitalize'}}>{meal}</button>)}</div>
    <div className="card menu-detail-card"><div className="menu-detail-head"><div><b>{tab[0].toUpperCase()+tab.slice(1)} Menu</b><p className="menu-last-updated">{exactIstDateTime(menuStatus?.published_at)?<><Clock3 size={14}/>Last updated: {exactIstDateTime(menuStatus?.published_at)} IST</>:<>Today's menu has not been updated yet.</>}</p></div>{menuStatus?.published_at&&<span className="status status-published">Published</span>}</div>
    {visibleItems.length?<MenuSections items={visibleItems} messId={mess?.id||''} bhaji1={menuStatus?.bhaji_1} bhaji2={menuStatus?.bhaji_2} dalName={menuStatus?.dal_name} specialNote={menuStatus?.special_note} availableFrom={menuStatus?.available_from?.slice(0,5)} availableUntil={menuStatus?.available_until?.slice(0,5)}/>:<div style={{padding:44,textAlign:'center'}}><CalendarDays size={28} className="muted"/><p style={{marginBottom:4}}>{items.length?'No menu items are available to students yet.':"Today's menu has not been updated yet."}</p><p className="muted" style={{fontSize:13}}>Please check back later.</p></div>}</div>
  </>}</div></PageShell>
}

function About(){return <PageShell><section className="container-page about-page"><p className="about-kicker">About MessFinder</p><h1>Good food should be easy<br/><em>to find.</em></h1><p className="about-lead">MessFinder helps students discover nearby messes, view today’s published meals and compare individual food prices before visiting.</p><div className="about-grid">{[['01','Discover','Find messes by name or nearby campus area.'],['02','Compare','Scan meal options and individual prices quickly.'],['03','Choose','Make an informed decision before you visit.']].map(([number,title,text])=><article className="card" key={title}><span>{number}</span><h3>{title}</h3><p>{text}</p></article>)}</div></section></PageShell>}

function OwnerLogin(){
  const [show,setShow]=useState(false);const [identifier,setIdentifier]=useState('');const [password,setPassword]=useState('');const [error,setError]=useState('');const [loading,setLoading]=useState(false);const navigate=useNavigate()
  async function login(e:React.FormEvent){
    e.preventDefault();setError('');setLoading(true)
    if(!supabase){
      if(identifier.trim().toLowerCase()==='owner@messfinder.demo'&&password==='Owner123!'){
        sessionStorage.setItem('demo_role','owner')
        navigate('/owner');return
      }
      if(identifier.trim().toLowerCase()==='admin@messfinder.demo'&&password==='Admin123!'){
        sessionStorage.setItem('demo_role','admin')
        navigate('/admin');return
      }
      setError('Use the demo credentials shown below, or connect Supabase.')
      setLoading(false);return
    }
    const {data,error}=await supabase.auth.signInWithPassword({email:identifier,password})
    if(error){setLoading(false);setError(error.message);return}
    const{data:profile,error:profileError}=await supabase.from('profiles').select('role,is_active').eq('id',data.user.id).maybeSingle()
    if(profileError||!profile||!profile.is_active){
      const{error:signOutError}=await supabase.auth.signOut()
      setLoading(false)
      setError(profileError?.message||signOutError?.message||'No active profile was found for this account. Ask your Supabase administrator to provision it.')
      return
    }
    setLoading(false)
    navigate(profile.role==='super_admin'?'/admin':'/owner')
  }
  function useDemo(role:'owner'|'admin'){
    const demo=role==='owner'?{email:'owner@messfinder.demo',password:'Owner123!'}:{email:'admin@messfinder.demo',password:'Admin123!'}
    setIdentifier(demo.email);setPassword(demo.password)
  }
  return <><Navbar/><SetupBanner/><main className="auth-page"><section className="auth-panel"><div className="auth-mark"><UtensilsCrossed size={22}/></div><p className="auth-kicker">{supabase?'Owner & Super Admin portal':'Demo & owner portal'}</p><h1>Welcome back</h1><p className="auth-copy">{supabase?'Sign in with the account provisioned for your role.':'Sign in to update your menu and keep students informed.'}</p><form onSubmit={login} className="auth-form"><label>Email or mobile number<input className="field" value={identifier} onChange={e=>setIdentifier(e.target.value)} placeholder="name@example.com" required/></label><label>Password<div className="password-field"><input className="field" type={show?'text':'password'} value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter your password" required/><button type="button" aria-label={show?'Hide password':'Show password'} onClick={()=>setShow(!show)}>{show?<EyeOff size={18}/>:<Eye size={18}/>}</button></div></label>{error&&<p className="form-error">{error}</p>}<div className="auth-options"><label><input type="checkbox"/>Remember me</label><Link to="/forgot-password">Forgot password?</Link></div><button className="btn btn-primary auth-submit" disabled={loading}>{loading?'Signing in…':'Sign in'}<ArrowRight size={17}/></button></form>{!supabase&&<><div className="demo-credentials"><div><p>Demo mess owner</p><b>owner@messfinder.demo</b><span>Password: Owner123!</span></div><button type="button" onClick={()=>useDemo('owner')}>Fill owner login</button></div><div className="demo-credentials"><div><p>Demo Super Admin</p><b>admin@messfinder.demo</b><span>Password: Admin123!</span></div><button type="button" onClick={()=>useDemo('admin')}>Fill admin login</button></div></>}</section></main></>
}

function ForgotPassword(){
 const [email,setEmail]=useState('');const [sent,setSent]=useState(false);const [error,setError]=useState('')
 async function submit(e:React.FormEvent){e.preventDefault();setError('');if(!supabase){setError('Supabase is not configured.');return}const {error}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:`${window.location.origin}/reset-password`});if(error)setError(error.message);else setSent(true)}
 return <><Navbar/><div style={{minHeight:'calc(100vh - 72px)',display:'grid',placeItems:'center',padding:24}}><form onSubmit={submit} className="card" style={{width:'min(420px,100%)',padding:32}}><h1 style={{fontSize:28,margin:'0 0 8px'}}>Reset your password</h1>{sent?<p style={{color:'#27633d'}}>If an account exists for this email, a secure reset link has been sent.</p>:<><p className="muted">Enter your registered email address.</p><input className="field" type="email" value={email} onChange={e=>setEmail(e.target.value)} required/><button className="btn btn-primary" style={{width:'100%',marginTop:14}}>Send reset link</button>{error&&<p style={{color:'#a33a32'}}>{error}</p>}</>}<Link to="/owner/login" style={{display:'block',textAlign:'center',marginTop:18,color:'#1f5038',fontWeight:700}}>Back to login</Link></form></div></>
}

function DashboardLayout({title,children}:{title:string;children:React.ReactNode}){
 const navigate=useNavigate();const [profile,setProfile]=useState<{full_name:string;user_id:string;mess_id:string|null}|null>(null)
 useEffect(()=>{if(!supabase)return;supabase.auth.getUser().then(async({data})=>{if(!data.user)return;const{data:p}=await supabase!.from('profiles').select('full_name,user_id,mess_id').eq('id',data.user.id).maybeSingle();setProfile(p as any)})},[])
 async function logout(){sessionStorage.removeItem('demo_role');await supabase?.auth.signOut();navigate('/owner/login')}
 const nav: [string,string,LucideIcon][]=[['Overview','/owner',LayoutDashboard],['My Menu','/owner/menu',Utensils],['Today','/owner/today',Sun],['Daily Menu','/owner/daily',CalendarRange],['Profile','/owner/profile',UserRound]]
 return <div className="dashboard-shell"><aside className="dashboard-sidebar"><Link to="/" className="dashboard-brand"><span className="brand-mark"><UtensilsCrossed size={17}/></span><span>MessFinder</span></Link><p className="sidebar-label">OWNER CONSOLE</p><nav>{nav.map(([label,path,Icon])=><Link key={String(path)} to={String(path)}><Icon size={18}/><span>{String(label)}</span></Link>)}</nav><button className="sidebar-logout" onClick={logout}><LogOut size={18}/>Logout</button></aside><main className="dashboard-main"><header className="dashboard-header"><div><p>Mess owner</p><h1>{title}</h1></div><div className="profile-chip"><span>{profile?.full_name?.[0]||'O'}</span><div><b>{profile?.full_name||'Owner'}</b><small>{profile?.user_id||'Account'}</small></div></div></header><div className="dashboard-content">{children}</div></main><nav className="owner-bottom-nav">{nav.slice(0,5).map(([label,path,Icon])=><Link key={String(path)} to={String(path)}><Icon size={19}/><span>{String(label)}</span></Link>)}</nav></div>
}

function OwnerDashboard(){
 const [mess,setMess]=useState<Mess|null>(null)
 useEffect(()=>{if(!supabase)return;supabase.auth.getUser().then(async({data})=>{if(!data.user)return;const{data:p}=await supabase!.from('profiles').select('mess_id').eq('id',data.user.id).maybeSingle();if(p?.mess_id){const{data:m}=await supabase!.from('messes').select('*').eq('id',p.mess_id).maybeSingle();setMess(m as Mess|null)}})},[])
 return <DashboardLayout title="Overview"><section className="owner-welcome card"><div><p>Assigned mess</p><h2>{mess?.name||'Loading assigned mess…'}</h2><span>{new Intl.DateTimeFormat('en-IN',{dateStyle:'long',timeZone:'Asia/Kolkata'}).format(new Date())}</span></div><div className="welcome-icon"><Store size={24}/></div></section><section className="meal-status-grid">{['Lunch','Dinner'].map(meal=><article className="card meal-status" key={meal}><div className="meal-status-icon"><Sun size={17}/></div><div><p>{meal}</p><span className="status status-pending">Not published</span></div><small>0:00 AM</small></article>)}</section><section className="quick-actions"><Link to="/owner/menu" className="card quick-action"><span><Utensils size={20}/></span><div><b>Manage menu</b><p>Update your food catalogue</p></div><ChevronRight size={18}/></Link><Link to="/owner/today" className="card quick-action"><span><Sun size={20}/></span><div><b>Update today</b><p>Publish today’s lunch or dinner menu</p></div><ChevronRight size={18}/></Link><Link to="/owner/daily" className="card quick-action"><span><CalendarRange size={20}/></span><div><b>Plan ahead</b><p>Create and schedule future menus</p></div><ChevronRight size={18}/></Link></section></DashboardLayout>
}

function Catalogue(){
 const [items,setItems]=useState<{id:string;item_name:string;standard_price:number;is_active:boolean}[]>([]);const [name,setName]=useState('');const [price,setPrice]=useState('');const [messId,setMessId]=useState<string|null>(null)
 useEffect(()=>{if(!supabase)return;supabase.auth.getUser().then(async({data})=>{if(!data.user)return;const{data:p}=await supabase!.from('profiles').select('mess_id').eq('id',data.user.id).maybeSingle();if(p?.mess_id){setMessId(p.mess_id);const{data}=await supabase!.from('food_items').select('*').eq('mess_id',p.mess_id).order('item_name');setItems((data||[]) as any)}})},[])
 async function add(e:React.FormEvent){e.preventDefault();if(!supabase||!messId||Number(price)<0)return;const{data,error}=await supabase.from('food_items').insert({mess_id:messId,item_name:name.trim(),standard_price:Number(price),is_active:true}).select().single();if(!error&&data){setItems(x=>[...x,data as any].sort((a,b)=>a.item_name.localeCompare(b.item_name)));setName('');setPrice('')}}
 async function toggle(item:{id:string;is_active:boolean}){const{error}=await supabase!.from('food_items').update({is_active:!item.is_active}).eq('id',item.id);if(!error)setItems(x=>x.map(i=>i.id===item.id?{...i,is_active:!i.is_active}:i))}
 return <DashboardLayout title="My Menu"><div className="catalogue-layout"><form onSubmit={add} className="card catalogue-form"><p className="section-kicker">NEW ITEM</p><h3>Add food item</h3><label>Item name<input className="field" value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. Chapati" required/></label><label>Standard price<div className="price-input"><span>₹</span><input className="field" type="number" min="0" step="0.01" value={price} onChange={e=>setPrice(e.target.value)} placeholder="0" required/></div></label><button className="btn btn-primary"><Plus size={17}/>Save item</button></form><div className="card catalogue-table"><div className="catalogue-head"><span>Food item</span><span>Standard price</span><span>Status</span></div>{items.map(item=><div className="catalogue-row" key={item.id}><b>{item.item_name}</b><strong>₹{Number(item.standard_price).toFixed(0)}</strong><button onClick={()=>toggle(item)} className={'status '+(item.is_active?'status-published':'status-pending')}>{item.is_active?'Active':'Inactive'}</button></div>)}{!items.length&&<div className="table-empty"><Utensils size={22}/><b>No catalogue items yet</b><p>Add your first reusable food item.</p></div>}</div></div></DashboardLayout>
}

function TodayMenu(){
 const [meal,setMeal]=useState<'lunch'|'dinner'>('lunch')
 const [items,setItems]=useState<{id:string;name:string;standard:number;today:number}[]>([])
 const [messId,setMessId]=useState<string|null>(null)
 const [publishedAt,setPublishedAt]=useState<string|null>(null)
 const [notice,setNotice]=useState('')
 const [bhaji1,setBhaji1]=useState('')
 const [bhaji2,setBhaji2]=useState('')
 const [dalName,setDalName]=useState('')
 const [availableFrom,setAvailableFrom]=useState('12:00')
 const [availableUntil,setAvailableUntil]=useState('15:00')
 const [specialNote,setSpecialNote]=useState('')

 useEffect(()=>{
   if(!supabase){setItems([{id:'1',name:'Rice Plate',standard:80,today:80},{id:'2',name:'Chapati Bhaji Plate',standard:35,today:35},{id:'3',name:'Extra Chapati',standard:7,today:7}]);return}
   supabase.auth.getUser().then(async({data})=>{
     if(!data.user)return
     const{data:p}=await supabase!.from('profiles').select('mess_id').eq('id',data.user.id).maybeSingle()
     if(p?.mess_id)setMessId(p.mess_id)
   })
 },[])

 useEffect(()=>{
   if(!supabase||!messId)return
   supabase.from('menus').select('id,published_at,is_published,bhaji_1,bhaji_2,dal_name,available_from,available_until,special_note').eq('mess_id',messId).eq('menu_date',todayKolkata()).eq('meal_type',meal).maybeSingle().then(async({data})=>{
     setPublishedAt(data?.is_published?data.published_at:null)
     setBhaji1(data?.bhaji_1||'')
     setBhaji2(data?.bhaji_2||'')
     setDalName(data?.dal_name||'')
     setAvailableFrom(data?.available_from?.slice(0,5)||'12:00')
     setAvailableUntil(data?.available_until?.slice(0,5)||'15:00')
     setSpecialNote(data?.special_note||'')
     if(data){
       const{data:menuItems}=await supabase!.from('menu_items').select('food_item_id,item_name_snapshot,price_snapshot').eq('menu_id',data.id).order('display_order')
       setItems((menuItems||[]).map((x:any,index:number)=>({id:x.food_item_id||`menu-item-${index}`,name:x.item_name_snapshot,standard:Number(x.price_snapshot),today:Number(x.price_snapshot)})))
     }else{
       const{data:catalogue}=await supabase!.from('food_items').select('id,item_name,standard_price').eq('mess_id',messId).eq('is_active',true).order('item_name')
       setItems((catalogue||[]).map((x:any)=>({id:x.id,name:x.item_name,standard:Number(x.standard_price),today:Number(x.standard_price)})))
     }
   })
 },[messId,meal])

 function addPreset(preset:'rice'|'chapati'|'special'|'extra-chapati'|'extra-rice'){
   const presets={
     rice:{id:`preset-rice-${Date.now()}`,name:'Rice Plate',standard:80,today:80},
     chapati:{id:`preset-chapati-${Date.now()}`,name:'Chapati Bhaji Plate',standard:35,today:35},
     special:{id:`preset-special-${Date.now()}`,name:'Special Occasion Menu',standard:120,today:120},
     'extra-chapati':{id:`preset-extra-chapati-${Date.now()}`,name:'Extra Chapati',standard:7,today:7},
     'extra-rice':{id:`preset-extra-rice-${Date.now()}`,name:'Extra Rice',standard:20,today:20},
   }
   setItems(current=>[...current,presets[preset]])
 }

 async function saveMenu(publish:boolean){
   if(!supabase||!messId){setNotice('Supabase is not configured.');return}
   setNotice('')
   if(!publish&&publishedAt){
     setNotice('Published menu is unchanged. Save it by publishing after editing.')
     return
   }
   const timestamp=new Date().toISOString()
   const menuPayload={
     mess_id:messId,
     menu_date:todayKolkata(),
     meal_type:meal,
     is_published:publish,
     published_at:publish?timestamp:null,
     updated_at:timestamp,
     bhaji_1:bhaji1.trim()||null,
     bhaji_2:bhaji2.trim()||null,
     dal_name:dalName.trim()||null,
     available_from:availableFrom||null,
     available_until:availableUntil||null,
     special_note:specialNote.trim()||null,
   }
   const{data:menu,error}=await supabase.from('menus').upsert(menuPayload,{onConflict:'mess_id,menu_date,meal_type'}).select('id,published_at').single()
   if(error||!menu){setNotice(error?.message||'Unable to save this menu.');return}
   await supabase.from('menu_items').delete().eq('menu_id',menu.id)
   if(items.length){
     const rows=items.map((item,index)=>({
       menu_id:menu.id,
       food_item_id:item.id.startsWith('menu-item-')?null:item.id,
       item_name_snapshot:item.name,
       price_snapshot:item.today,
       display_order:index,
     }))
     const{error:itemError}=await supabase.from('menu_items').insert(rows)
     if(itemError){setNotice(itemError.message);return}
   }
   if(publish)setPublishedAt(menu.published_at||timestamp)
   setNotice(publish?`${mealTitle} published successfully.`:`${mealTitle} draft saved.`)
 }
 const mealTitle=meal[0].toUpperCase()+meal.slice(1)
 return <DashboardLayout title="Today's Menu"><div className="today-toolbar card"><div className="meal-tabs">{(['lunch','dinner'] as const).map(m=><button key={m} className={meal===m?'active':''} onClick={()=>setMeal(m)}>{m}</button>)}</div><div className="publish-state"><span className={publishedAt?'status status-published':'status status-pending'}>{publishedAt?'Published':'Draft'}</span><small>{publishedAt?exactIstDateTime(publishedAt):todayKolkata()}</small></div></div>{notice&&<div className={notice.includes('successfully')?'publish-notice success':'publish-notice'}>{notice}</div>}<div className="today-layout"><section className="card menu-editor"><div className="menu-editor-head"><div><p>MENU ITEMS</p><h3>{mealTitle}</h3></div><button className="btn btn-secondary" onClick={()=>addPreset('rice')}><Plus size={16}/>Rice plate</button></div><div className="plate-presets"><button onClick={()=>addPreset('rice')}>Rice plate</button><button onClick={()=>addPreset('chapati')}>Chapati bhaji</button><button onClick={()=>addPreset('special')}>Special menu</button><button onClick={()=>addPreset('extra-chapati')}>Extra chapati</button><button onClick={()=>addPreset('extra-rice')}>Extra rice</button> </div><div className="daily-update-fields"><label>Bhaji 1<input className="field" value={bhaji1} onChange={e=>setBhaji1(e.target.value)} placeholder="Today’s first bhaji"/></label><label>Bhaji 2<input className="field" value={bhaji2} onChange={e=>setBhaji2(e.target.value)} placeholder="Today’s second bhaji"/></label><label>Dal<input className="field" value={dalName} onChange={e=>setDalName(e.target.value)} placeholder="Dal name"/></label><label>Available from<input className="field" type="time" value={availableFrom} onChange={e=>setAvailableFrom(e.target.value)}/></label><label>Available until<input className="field" type="time" value={availableUntil} onChange={e=>setAvailableUntil(e.target.value)}/></label><label>Special note<input className="field" value={specialNote} onChange={e=>setSpecialNote(e.target.value)} placeholder="Festival, holiday or special menu"/></label></div><div className="editor-items">{items.map((item,index)=><div className="editor-row" key={item.id}><span className="drag-grip">{index+1}</span><div className="editor-item-name"><b>{item.name}</b><small>Standard ₹{item.standard}</small></div><label><span>Today's price</span><div className="today-price"><span>₹</span><input type="number" min="0" step="0.01" value={item.today} onChange={e=>setItems(x=>x.map(i=>i.id===item.id?{...i,today:Number(e.target.value)}:i))}/></div></label><button className="remove-item" aria-label={`Remove ${item.name}`} onClick={()=>setItems(x=>x.filter(i=>i.id!==item.id))}><Trash2 size={17}/></button></div>)}</div>{items.length===0&&<div className="table-empty"><Utensils size={22}/><b>No items in this meal</b><p>Add from your catalogue.</p></div>}<div className="editor-actions"><button className="btn btn-secondary" onClick={()=>saveMenu(false)}><Save size={16}/>Save draft</button><button className="btn btn-primary" disabled={items.length===0} onClick={()=>saveMenu(true)}>Publish {mealTitle}</button></div></section> <aside className="card live-preview"><p>LIVE PREVIEW</p><h3>{mealTitle}</h3>{(bhaji1||bhaji2)&&<div className="preview-bhaji"><span>{bhaji1||'Bhaji 1'}</span>{bhaji2&&<span>{bhaji2}</span>}{dalName&&<span>{dalName}</span>}</div>}<small className="preview-time">{availableFrom}–{availableUntil}</small>{publishedAt&&<p className="preview-last-updated"><Clock3 size={12}/>Last published: {exactIstDateTime(publishedAt)} IST</p>}<div>{items.map(item=><div className="preview-row" key={item.id}><span>{item.name}</span><strong>₹{item.today}</strong></div>)}</div>{items.length===0&&<p className="muted">Items will appear here.</p>}</aside></div></DashboardLayout>
}

function DailyMenu(){
 const [date,setDate]=useState(todayKolkata())
 const [meal,setMeal]=useState<'lunch'|'dinner'>('lunch')
 const [messId,setMessId]=useState<string|null>(null)
 const [items,setItems]=useState<{id:string;name:string;today:number}[]>([])
 const [bhaji1,setBhaji1]=useState('')
 const [bhaji2,setBhaji2]=useState('')
 const [dalName,setDalName]=useState('')
 const [availableFrom,setAvailableFrom]=useState('12:00')
 const [availableUntil,setAvailableUntil]=useState('15:00')
 const [specialNote,setSpecialNote]=useState('')
 const [publishedAt,setPublishedAt]=useState<string|null>(null)
 const [notice,setNotice]=useState('')

 useEffect(()=>{
   if(!supabase)return
   supabase.auth.getUser().then(async({data})=>{
     if(!data.user)return
     const{data:p}=await supabase!.from('profiles').select('mess_id').eq('id',data.user.id).maybeSingle()
     if(p?.mess_id)setMessId(p.mess_id)
   })
 },[])

 useEffect(()=>{
   if(!supabase||!messId)return
   supabase.from('menus').select('id,published_at,is_published,bhaji_1,bhaji_2,dal_name,available_from,available_until,special_note').eq('mess_id',messId).eq('menu_date',date).eq('meal_type',meal).maybeSingle().then(async({data})=>{
     setPublishedAt(data?.is_published?data.published_at:null)
     setBhaji1(data?.bhaji_1||'')
     setBhaji2(data?.bhaji_2||'')
     setDalName(data?.dal_name||'')
     setAvailableFrom(data?.available_from?.slice(0,5)||'12:00')
     setAvailableUntil(data?.available_until?.slice(0,5)||'15:00')
     setSpecialNote(data?.special_note||'')
     if(data){
       const{data:menuItems}=await supabase!.from('menu_items').select('food_item_id,item_name_snapshot,price_snapshot').eq('menu_id',data.id).order('display_order')
       setItems((menuItems||[]).map((x:any,index:number)=>({id:x.food_item_id||`menu-item-${index}`,name:x.item_name_snapshot,today:Number(x.price_snapshot)})))
     }else setItems([])
   })
 },[messId,date,meal])

 async function saveMenu(publish:boolean){
   if(!supabase||!messId){setNotice('Supabase is not configured.');return}
   const timestamp=new Date().toISOString()
   const{data:menu,error}=await supabase.from('menus').upsert({
     mess_id:messId,menu_date:date,meal_type:meal,is_published:publish,
     published_at:publish?timestamp:null,updated_at:timestamp,
     bhaji_1:bhaji1.trim()||null,bhaji_2:bhaji2.trim()||null,
     dal_name:dalName.trim()||null,available_from:availableFrom||null,
     available_until:availableUntil||null,special_note:specialNote.trim()||null,
   },{onConflict:'mess_id,menu_date,meal_type'}).select('id,published_at').single()
   if(error||!menu){setNotice(error?.message||'Unable to save this menu.');return}
   await supabase.from('menu_items').delete().eq('menu_id',menu.id)
   if(items.length)await supabase.from('menu_items').insert(items.map((item,index)=>({
     menu_id:menu.id,
     food_item_id:item.id.startsWith('menu-item-')?null:item.id,
     item_name_snapshot:item.name,
     price_snapshot:item.today,
     display_order:index,
   })))
   if(publish)setPublishedAt(menu.published_at||timestamp)
   setNotice(publish?'Daily menu published successfully.':'Daily menu draft saved.')
 }

 return <DashboardLayout title="Daily Menu"><div className="card daily-layout"><div className="daily-toolbar"><div><p>MENU DATE</p><h3>Select a day</h3></div><div className="daily-date-controls"><span className={publishedAt?'status status-published':'status status-pending'}>{publishedAt?'Published':'Draft'}</span><input type="date" className="field" value={date} onChange={e=>setDate(e.target.value)}/></div></div><div className="daily-meal-tabs">{(['lunch','dinner'] as const).map(m=><button key={m} className={meal===m?'active':''} onClick={()=>setMeal(m)}>{m}</button>)}</div>{notice&&<div className="publish-notice">{notice}</div>}<div className="daily-update-fields"><label>Bhaji 1<input className="field" value={bhaji1} onChange={e=>setBhaji1(e.target.value)} placeholder="Today’s first bhaji"/></label><label>Bhaji 2<input className="field" value={bhaji2} onChange={e=>setBhaji2(e.target.value)} placeholder="Today’s second bhaji"/></label><label>Dal<input className="field" value={dalName} onChange={e=>setDalName(e.target.value)} placeholder="Dal name"/></label><label>Available from<input className="field" type="time" value={availableFrom} onChange={e=>setAvailableFrom(e.target.value)}/></label><label>Available until<input className="field" type="time" value={availableUntil} onChange={e=>setAvailableUntil(e.target.value)}/></label><label>Special note<input className="field" value={specialNote} onChange={e=>setSpecialNote(e.target.value)} placeholder="Festival or special occasion"/></label></div><div className="daily-menu-items"><div className="daily-items-head"><b>Full menu items</b><button className="btn btn-secondary" onClick={()=>setItems(current=>[...current,{id:`item-${Date.now()}`,name:'New item',today:0}])}><Plus size={16}/>Add item</button></div>{items.map((item,index)=><div className="daily-item-row" key={item.id}><span>{index+1}</span><input className="field" value={item.name} onChange={e=>setItems(current=>current.map(i=>i.id===item.id?{...i,name:e.target.value}:i))}/><div className="today-price"><span>₹</span><input type="number" min="0" value={item.today} onChange={e=>setItems(current=>current.map(i=>i.id===item.id?{...i,today:Number(e.target.value)}:i))}/></div><button className="remove-item" onClick={()=>setItems(current=>current.filter(i=>i.id!==item.id))}><Trash2 size={16}/></button></div>)}</div><div className="editor-actions"><button className="btn btn-secondary" onClick={()=>saveMenu(false)}><Save size={16}/>Save draft</button><button className="btn btn-primary" onClick={()=>saveMenu(true)}>Publish daily menu</button></div></div></DashboardLayout>
}

function OwnerProfile(){
 const [profile,setProfile]=useState<any>(null);const [password,setPassword]=useState('');const [message,setMessage]=useState('')
 useEffect(()=>{if(!supabase)return;supabase.auth.getUser().then(async({data})=>{if(!data.user)return;const{data:p}=await supabase!.from('profiles').select('*,messes(name)').eq('id',data.user.id).maybeSingle();setProfile(p)})},[])
 async function changePassword(e:React.FormEvent){e.preventDefault();setMessage('');if(!supabase)return;const{error}=await supabase.auth.updateUser({password});setMessage(error?.message||'Password updated successfully.');setPassword('')}
 const fields=[
  ['Owner name',profile?.full_name||''],['User ID',profile?.user_id||''],['Email',profile?.email||''],['Mobile',profile?.mobile||''],['Assigned mess',profile?.messes?.name||''],['Email verification',profile?.email_verified?'Verified':'Pending']
 ]
 return (
  <DashboardLayout title="Profile">
   <div className="card" style={{padding:24,maxWidth:760}}>
    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:18}}>
     {fields.map(([label,value]) => <div key={label}><p className="muted" style={{margin:'0 0 5px',fontSize:13}}>{label}</p><b>{value}</b></div>)}
    </div>
    <form onSubmit={changePassword} style={{borderTop:'1px solid #edf0ed',marginTop:24,paddingTop:20,maxWidth:420}}>
     <label style={{display:'grid',gap:7,fontWeight:700}}>New password<input className="field" type="password" minLength={8} value={password} onChange={e=>setPassword(e.target.value)} required/></label>
     <button className="btn btn-primary" style={{marginTop:12}}>Change password</button>
     {message&&<p style={{color:'#27633d'}}>{message}</p>}
    </form>
   </div>
  </DashboardLayout>
 )
}

function ResetPassword(){
 const [password,setPassword]=useState('');const [confirm,setConfirm]=useState('');const [message,setMessage]=useState('');const navigate=useNavigate()
 async function submit(e:React.FormEvent){e.preventDefault();if(password!==confirm){setMessage('Passwords do not match.');return}if(!supabase)return;const{error}=await supabase.auth.updateUser({password});if(error)setMessage(error.message);else{setMessage('Password updated successfully.');setTimeout(()=>navigate('/owner/login'),800)}}
 return <div style={{minHeight:'100vh',display:'grid',placeItems:'center',padding:24}}><form className="card" onSubmit={submit} style={{width:'min(420px,100%)',padding:32}}><h1 style={{fontSize:28}}>Set new password</h1><label style={{display:'grid',gap:7,fontWeight:700}}>New password<input className="field" type="password" minLength={8} value={password} onChange={e=>setPassword(e.target.value)} required/></label><label style={{display:'grid',gap:7,fontWeight:700,marginTop:14}}>Confirm password<input className="field" type="password" value={confirm} onChange={e=>setConfirm(e.target.value)} required/></label><button className="btn btn-primary" style={{width:'100%',marginTop:16}}>Update password</button>{message&&<p style={{color:'#27633d'}}>{message}</p>}</form></div>
}

function AdminLayout({title,children}:{title:string;children:React.ReactNode}){
 const navigate=useNavigate()
 async function logout(){sessionStorage.removeItem('demo_role');await supabase?.auth.signOut();navigate('/owner/login')}
 const nav: [string,string,LucideIcon][]=[['Overview','/admin',LayoutDashboard],['Messes','/admin/messes',Store],['Owners','/admin/owners',UserRound],['Menu monitoring','/admin/menus',Utensils]]
 return <div className="dashboard-shell admin-shell"><aside className="dashboard-sidebar"><Link to="/" className="dashboard-brand"><span className="brand-mark"><ShieldCheck size={17}/></span><span>MessFinder</span></Link><p className="sidebar-label">SUPER ADMIN</p><nav>{nav.map(([label,path,Icon])=><Link key={String(path)} to={String(path)}><Icon size={18}/><span>{String(label)}</span></Link>)}</nav><button className="sidebar-logout" onClick={logout}><LogOut size={18}/>Logout</button></aside><main className="dashboard-main"><header className="dashboard-header"><div><p>Administration</p><h1>{title}</h1></div><div className="profile-chip"><span>A</span><div><b>Super Admin</b><small>Full access</small></div></div></header><div className="dashboard-content">{children}</div></main><nav className="owner-bottom-nav">{nav.map(([label,path,Icon])=><Link key={String(path)} to={String(path)}><Icon size={19}/><span>{String(label)}</span></Link>)}</nav></div>
}

function AdminDashboard(){
 const [messes,setMesses]=useState<Mess[]>([])
 useEffect(()=>{supabase?.from('messes').select('*').order('name').then(({data})=>setMesses((data||[]) as Mess[]))},[])
 const metrics:[string,string|number,LucideIcon][]=[['Total messes',messes.length,Store],['Active messes',messes.filter(m=>m.is_active).length,Sun],['Inactive messes',messes.filter(m=>!m.is_active).length,ShieldCheck],['Owner accounts','—',UserRound]]
 return <AdminLayout title="Overview"><section className="metric-grid">{metrics.map(([label,value,Icon])=><article className="card metric-card" key={label}><div><p>{label}</p><b>{value}</b></div><span><Icon size={20}/></span></article>)}</section><section className="card monitor-table"><div className="monitor-head"><span>Mess name</span><span>Lunch</span><span>Dinner</span></div>{messes.map(m=><div className="monitor-row" key={m.id}><b>{m.name}</b>{['Lunch','Dinner'].map(x=><span key={x} className="status status-pending">Pending</span>)}</div>)}{!messes.length&&<div className="table-empty"><Store size={22}/><b>No messes available</b><p>Add a mess to begin monitoring.</p></div>}</section></AdminLayout>
}

function AdminMesses(){
 const [messes,setMesses]=useState<Mess[]>([]);const [open,setOpen]=useState(false);const [form,setForm]=useState({name:'',address:'',area:'',contact_number:'',latitude:'',longitude:''})
 async function load(){const{data}=await supabase?.from('messes').select('*').order('name')||{data:[]};setMesses((data||[]) as Mess[])}
 useEffect(()=>{load()},[])
 async function create(e:React.FormEvent){e.preventDefault();if(!supabase)return;const{error}=await supabase.from('messes').insert({...form,latitude:form.latitude?Number(form.latitude):null,longitude:form.longitude?Number(form.longitude):null,is_active:true});if(!error){setOpen(false);setForm({name:'',address:'',area:'',contact_number:'',latitude:'',longitude:''});load()}}
 async function toggle(m:Mess){await supabase?.from('messes').update({is_active:!m.is_active}).eq('id',m.id);load()}
 return <AdminLayout title="Manage Messes"><div style={{display:'flex',justifyContent:'space-between',marginBottom:16}}><input className="field" style={{maxWidth:300}} placeholder="Search messes"/><button className="btn btn-primary" onClick={()=>setOpen(!open)}>Add New Mess</button></div>{open&&<form onSubmit={create} className="card" style={{padding:20,display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:12,marginBottom:16}}>{[['name','Mess name'],['address','Full address'],['area','Area'],['contact_number','Contact number'],['latitude','Latitude'],['longitude','Longitude']].map(([key,label])=><input key={key} className="field" placeholder={label} value={(form as any)[key]} onChange={e=>setForm({...form,[key]:e.target.value})} required={key==='name'||key==='address'||key==='area'}/>) }<button className="btn btn-primary">Create Mess</button></form>}<div className="card" style={{overflow:'hidden'}}>{messes.map(m=><div key={m.id} style={{display:'grid',gridTemplateColumns:'2fr 1fr 120px',alignItems:'center',padding:'16px 18px',borderBottom:'1px solid #f0f2f0'}}><div><b>{m.name}</b><p className="muted" style={{margin:'4px 0 0',fontSize:13}}>{m.area}</p></div><span className={'status '+(m.is_active?'status-published':'status-pending')}>{m.is_active?'Active':'Inactive'}</span><button className="btn btn-secondary" onClick={()=>toggle(m)}>{m.is_active?'Deactivate':'Activate'}</button></div>)}</div></AdminLayout>
}

function AdminOwners(){return <AdminLayout title="Manage Owners"><div className="card" style={{padding:24,textAlign:'center'}}><h3>No owner accounts loaded</h3><p className="muted">Create accounts through the secure Supabase Edge Function.</p></div></AdminLayout>}
function AdminMenus(){
 const [menus,setMenus]=useState<AdminSpecialMenu[]>([])
 const [loading,setLoading]=useState(true)
 const [error,setError]=useState('')
 const [notice,setNotice]=useState('')
 const [busyId,setBusyId]=useState<string|null>(null)

 async function load(){
  setLoading(true);setError('')
  if(!supabase){
   const today=todayKolkata()
   const demoRows=demoMesses.flatMap(mess=>{
    const demo=demoMenus[mess.id]
    if(!demo)return []
    return (['lunch','dinner'] as const).flatMap(meal=>{
     const special=completeDemoMenu(demo,meal).find(item=>/special/i.test(item.item_name_snapshot))
     return special?[{
      id:`demo-${mess.id}-${today}-${meal}`,
      messId:mess.id,
      messName:mess.name,
      date:today,
      meal,
      isPublished:true,
      isVisible:localStorage.getItem(demoSpecialMenuKey(mess.id,today,meal))==='true',
      name:special.item_name_snapshot,
      reason:demo.specialNote||null,
     }]:[]
    })
   })
   setMenus(demoRows);setLoading(false);return
  }
  try{
   const{data,error:queryError}=await supabase.from('menus')
    .select('id,mess_id,menu_date,meal_type,is_published,special_menu_visible,special_note,messes(name),menu_items(item_name_snapshot,price_snapshot)')
    .in('meal_type',['lunch','dinner']).gte('menu_date',todayKolkata()).order('menu_date',{ascending:true}).limit(100)
   if(queryError){setError(queryError.message);setMenus([]);return}
   const rows=(data||[]) as AdminMenuQueryRow[]
   setMenus(rows.flatMap(row=>{
    const special=(row.menu_items||[]).find(item=>/special/i.test(item.item_name_snapshot))
    return special?[{
     id:row.id,
     messId:row.mess_id,
     messName:(Array.isArray(row.messes)?row.messes[0]?.name:row.messes?.name)||'Mess',
     date:row.menu_date,
     meal:row.meal_type,
     isPublished:row.is_published,
     isVisible:row.special_menu_visible,
     name:special.item_name_snapshot,
     reason:row.special_note,
    }]:[]
   }))
  }catch(loadError){
   setError(loadError instanceof Error?loadError.message:'Unable to load special menus.')
   setMenus([])
  }finally{setLoading(false)}
 }

 useEffect(()=>{void load()},[])

 async function toggle(menu:AdminSpecialMenu){
  if(!menu.isPublished)return
  const isVisible=!menu.isVisible
  setError('');setNotice('')
  if(!supabase){
   localStorage.setItem(demoSpecialMenuKey(menu.messId,menu.date,menu.meal),String(isVisible))
   setMenus(current=>current.map(item=>item.id===menu.id?{...item,isVisible}:item))
   setNotice(`${menu.name} is now ${isVisible?'visible to':'hidden from'} students.`)
   return
  }
  setBusyId(menu.id)
  try{
   const{error:updateError}=await supabase.from('menus').update({special_menu_visible:isVisible}).eq('id',menu.id)
   if(updateError){setError(updateError.message);return}
   setMenus(current=>current.map(item=>item.id===menu.id?{...item,isVisible}:item))
   setNotice(`${menu.name} is now ${isVisible?'visible to':'hidden from'} students.`)
  }catch(updateError){
   setError(updateError instanceof Error?updateError.message:'Unable to update special menu visibility.')
  }finally{setBusyId(null)}
 }

 return <AdminLayout title="Menu Monitoring">
  <section className="admin-special-intro card"><h2>Special menu visibility</h2><p>Special menus stay hidden from students until you publish them here. You can show or hide each mess, meal, and date at any time.</p></section>
  {error&&<div className="publish-notice admin-error">{error}</div>}
  {notice&&<div className="publish-notice success">{notice}</div>}
  {loading?<p className="muted">Loading special menus…</p>:menus.length?<div className="admin-special-list">{menus.map(menu=><article className="card admin-special-row" key={menu.id}>
   <div className="admin-special-info"><div className="admin-special-title"><div><span className="section-kicker">{menu.messName} · {menu.meal}</span><h3>{menu.name}</h3></div><span className={`status ${menu.isPublished&&menu.isVisible?'status-published':'status-pending'}`}>{menu.isPublished&&menu.isVisible?'Visible to students':'Hidden'}</span></div>
    <p>{menu.reason||'No special menu reason provided.'}</p><small>{new Intl.DateTimeFormat('en-IN',{dateStyle:'long',timeZone:'Asia/Kolkata'}).format(new Date(`${menu.date}T12:00:00+05:30`))}{!menu.isPublished?' · Owner must publish this menu first':''}</small>
   </div>
   <button className={`btn ${menu.isPublished&&menu.isVisible?'btn-secondary':'btn-primary'}`} disabled={!menu.isPublished||busyId===menu.id} onClick={()=>toggle(menu)}>{!menu.isPublished?'Menu not published':busyId===menu.id?'Saving…':menu.isVisible?'Hide special menu':'Publish special menu'}</button>
  </article>)}</div>:<div className="card table-empty"><Utensils size={22}/><b>No special menu items found</b><p>Only menus with a special item appear here.</p></div>}
 </AdminLayout>
}

function AppRoutes(){
 return <Routes>
  <Route path="/" element={<Home/>}/><Route path="/explore" element={<Explore/>}/><Route path="/mess/:id" element={<MessDetail/>}/><Route path="/about" element={<About/>}/>
  <Route path="/owner/login" element={<OwnerLogin/>}/><Route path="/forgot-password" element={<ForgotPassword/>}/><Route path="/reset-password" element={<ResetPassword/>}/>
  <Route path="/owner" element={<OwnerDashboard/>}/><Route path="/owner/menu" element={<Catalogue/>}/><Route path="/owner/today" element={<TodayMenu/>}/><Route path="/owner/daily" element={<DailyMenu/>}/><Route path="/owner/profile" element={<OwnerProfile/>}/>
  <Route path="/admin/login" element={<OwnerLogin/>}/>
  <Route path="/admin" element={<AdminDashboard/>}/><Route path="/admin/messes" element={<AdminMesses/>}/><Route path="/admin/owners" element={<AdminOwners/>}/><Route path="/admin/menus" element={<AdminMenus/>}/>
  <Route path="*" element={<Navigate to="/" replace/>}/>
 </Routes>
}

export default function App(){return <BrowserRouter><AppRoutes/></BrowserRouter>}
