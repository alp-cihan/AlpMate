import Practice from "./Practice"
import Trends,{outcome,result} from './Trends'
import React,{useState} from 'react'
import {average} from './accuracy.mjs'
import {ChevronRight,LayoutDashboard,ChartNoAxesCombined,History} from 'lucide-react'
const owner=g=>g[g.color].toLowerCase()
const rival=g=>g[g.color==='white'?'black':'white']
const unique=a=>Array.from(new Set(a))
export default function Dashboard({games,onOpen,tr,t,pct}){
 const players=unique(games.map(owner))
 const [player,choose]=useState(players.includes('pashalp')?'pashalp':players[0])
 const mine=games.filter(g=>owner(g)===player)
 const depths=unique(mine.map(g=>g.depth))
 const [depth,setDepth]=useState(15)
 const d=depths.includes(depth)?depth:depths[0]
 const [rapid,setRapid]=useState(false)
 const [min,limit]=useState(false)
 const entries=mine.filter(g=>g.depth===d&&(!rapid||g.time_class==='rapid'&&g.rated)&&(!min||g.rows.length>=10))
 const rows=entries.flatMap(g=>g.rows)
 const sum=entries.reduce((s,g)=>s+average(g.rows),0)
 const stats=[[tr?'Maç':'Games',entries.length],[tr?'Hamle':'Moves',rows.length],
 [tr?'Hamle ortalaması':'Move average',rows.length?pct(average(rows)):'—'],
 [tr?'Maç ortalaması':'Game average',entries.length?pct(sum/entries.length):'—']]
 return <section className="dash" id="profile">
 <div className="rail">
 {[[LayoutDashboard,'profile',tr?'Profil':'Profile'],[ChartNoAxesCombined,'trends',tr?'İstatistik':'Stats'],[History,'games',tr?'Maçlar':'Games']].map(([Icon,id,text])=>
 <button key={id} onClick={()=>id==='profile'?window.scrollTo(0,0):document.getElementById(id).scrollIntoView()}><Icon size={20}/>{text}</button>)}
 </div>
 <div className="row filters"><h1>{tr?'Performans':'Performance'}</h1>
 <select aria-label={tr?'Oyuncu':'Player'} value={player} onChange={e=>choose(e.target.value)}>{players.map(p=><option key={p}>{p}</option>)}</select>
 <select aria-label={t.depth} value={d} onChange={e=>setDepth(+e.target.value)}>{depths.map(n=><option key={n} value={n}>{t.depth} {n}</option>)}</select>
 <button aria-pressed={rapid} onClick={()=>setRapid(!rapid)}>{tr?'Dereceli Rapid':'Rated Rapid'}</button>
 <button aria-pressed={min} onClick={()=>limit(!min)}>{tr?'10+ hamle':'10+ moves'}</button><Practice entries={entries} tr={tr} t={t}/></div>
 <div className="stats">{stats.map(([k,v])=><article key={k}><label>{k}</label><h2>{v}</h2></article>)}</div>
 <Trends entries={entries} tr={tr} t={t} open={g=>onOpen(games.indexOf(g))}/>
 <article className="archive" id="games"><div className="row"><label>{tr?'Son maçlar':'Recent games'}</label><span className="muted">AlpMate Accuracy · D{d}</span></div>
 {!entries.length&&<p>{tr?'Bu filtrelerle maç bulunamadı.':'No games match these filters.'}</p>}
 {entries.map(g=><button key={g.id} onClick={()=>onOpen(games.indexOf(g))}>
 <b><em className={result(g)} title={outcome(g,tr)}>{outcome(g,tr)[0]}</em>{rival(g)}</b><small>{t.date(g.end_time)}</small><span>{t.mode(g.time_class)}</span>
 <span>{g.rows.length} {tr?'hamle':'moves'}</span><i><div style={{width:average(g.rows)+'%'}}/></i><b>{pct(average(g.rows))}</b><ChevronRight size={16}/></button>)}
 </article></section>
}
