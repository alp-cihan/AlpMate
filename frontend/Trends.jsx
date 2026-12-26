import React,{useState} from 'react'

export function result(g){
 const score=g.pgn?.match(/\[Result\s+"([^"]+)"\]/i)?.[1] ?? g.pgn?.trim().split(/\s+/).at(-1)
 if(score==='1/2-1/2')return 'draw'
 if(!['1-0','0-1'].includes(score))return 'unknown'
 return (score==='1-0')===(g.color==='white')?'win':'loss'
}
export function outcome(g,tr){
 return (tr?{win:'Galibiyet',loss:'Mağlubiyet',draw:'Beraberlik',unknown:'—'}:{win:'Win',loss:'Loss',draw:'Draw',unknown:'—'})[result(g)]
}
const elo=g=>g[g.color+'_rating']
export default function Trends({entries,tr,t,open}){
 const [mode,setMode]=useState('rapid')
 const rated=entries.filter(g=>g.rated&&Number(elo(g))>0)
 const modes=[...new Set(rated.map(g=>g.time_class))]
 const active=modes.includes(mode)?mode:modes[0]
 const matches=rated.filter(g=>g.time_class===active).reverse()
 const values=matches.map(elo)
 const lo=Math.min(...values),hi=Math.max(...values)
 const pts=values.map((v,i)=>[values.length===1?300:12+i*576/(values.length-1),hi===lo?60:105-(v-lo)*90/(hi-lo)])
 const path='M'+pts.join(' L')
 const [focus,update]=useState(null)
 const point=matches.includes(focus)?focus:matches.at(-1)
 const totals=['win','draw','loss','unknown'].map(k=>entries.filter(g=>result(g)===k).length)
 const labels=tr?['Galibiyet','Beraberlik','Mağlubiyet','Belirsiz']:['Wins','Draws','Losses','Unknown']
 return <div className="insights" id="trends">
 <article><div className="row"><label>{tr?'Dereceli maç puanı':'Rated game history'}</label>
 {active&&<select aria-label={tr?'Oyun türü':'Time class'} value={active} onChange={e=>setMode(e.target.value)}>{modes.map(m=><option key={m} value={m}>{t.mode(m)}</option>)}</select>}</div>
 {point?<><div className="row"><h2>{elo(point)}</h2><span className="muted">{t.date(point.end_time)} · {point[point.color==='white'?'black':'white']}</span></div>
 <svg className="trend" viewBox="0 0 600 120" preserveAspectRatio="none" onMouseLeave={()=>update(null)}>
 <defs><linearGradient id="shade" x2="0" y2="1"><stop stopColor="var(--accent)" stopOpacity=".27"/><stop offset="100%" stopColor="var(--accent)" stopOpacity="0"/></linearGradient></defs>
 {[15,60,105].map(y=><path key={y} d={'M0 '+y+'h600'} stroke="var(--edge)" strokeDasharray="4 6"/>)}
 <path d={path+'V120 H12 Z'} fill="url(#shade)"/><path d={path} fill="none" stroke="var(--accent)" strokeWidth="2.5" vectorEffect="non-scaling-stroke"/>
 {pts.map(([x,y],i)=><circle key={i} cx={x} cy={y} r={matches[i]===point?6:3} fill={matches[i]===point?'var(--ink)':'var(--accent)'}/>)}
 {pts.map(([x],i)=>{const w=pts.length>1?576/(pts.length-1):600;return <rect key={i} x={x-w/2} width={w} height="120" fill="transparent" onMouseEnter={()=>update(matches[i])} onClick={()=>open(matches[i])}/>})}
 </svg><div className="row muted"><span>{t.date(matches[0].end_time)}</span><span>{tr?'En yüksek':'Peak'} {hi}</span><span>{t.date(matches.at(-1).end_time)}</span></div></>:<p>{tr?'Dereceli puan verisi yok.':'No rated games with ratings.'}</p>}</article>
 <article><label>{tr?'Maç sonuçları':'Game results'}</label>
 <h2>{entries.length?(100*totals[0]/entries.length).toLocaleString(tr?'tr-TR':'en-US',{maximumFractionDigits:1})+'%':'—'} <small>{tr?'galibiyet':'win rate'}</small></h2>
 <div className="resultBar">{totals.map((n,i)=><i key={i} style={{flex:n}}/>)}</div>
 {labels.map((label,i)=>i===3&&!totals[3]?null:<div className="resultRow" key={i}><i className={'dot d'+i}/>{label}<b>{totals[i]}</b></div>)}</article></div>
}
