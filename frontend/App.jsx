import Dashboard from './Dashboard'
import {average,accuracy,timeline} from './accuracy.mjs'
import {Evaluation,Material,Quality,historyFor,positionInfo} from './indicators'
import {initialLanguage,applyLanguage,language} from './language'
import React,{useState as state,useEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {Chess} from 'chess.js'
import init from 'sql.js/dist/sql-wasm-inline.js'
import {ChessKnight,ArrowLeftRight,ChevronLeft,ChevronRight,ChevronsLeft,ChevronsRight,Database,ChevronDown,ChartNoAxesCombined,Sun,Moon,ArrowUpRight,Star,Eye,EyeOff,ChessKing,RotateCcw,Layers} from 'lucide-react'
import pieces from './pieces'
import demo from './demo.json'
import './style.css'
function latest(gs){
 const seen=new Set()
 return gs.filter(g=>{
   const key=JSON.stringify([g.url,g.color,g.depth])
   if(seen.has(key))return false
   seen.add(key)
   return true
 })
}
async function read(file){
 const SQL=await init(), db=new SQL.Database(new Uint8Array(await file.arrayBuffer()))
 try{
 const data=db.exec(`select r.id,g.url,g.rated,white,black,white_rating,black_rating,time_class,color,depth,engine,end_time,
 ply,fen,played,best,best_score,played_score,loss_cp,label,recommended_line,played_line
 from reviews r join games g on g.url=r.game_url join review_moves m on m.review_id=r.id
 order by end_time desc,r.id desc,ply`)[0]
 if(!data)throw Error()
 const games=new Map()
 for(const row of data.values){
 const o=Object.fromEntries(data.columns.map((k,i)=>[k,row[i]]))
 if(!games.has(o.id)) games.set(o.id,{...o,rows:[]})
 games.get(o.id).rows.push(o)
 }
 const pgn=db.exec('SELECT r.id,g.pgn FROM reviews r JOIN games g ON g.url=r.game_url')[0]
 for (const [id,text] of pgn?.values??[]) if(games.has(id))games.get(id).pgn=text
 return [...games.values()]
 }finally{db.close()}
}
const seq=n=>Array.from({length:n},(_,i)=>i)
const score=s=>s.includes('#')?(s.includes('-')?-1500:1500):Number(s)
const tone=r=>['Matı kaçırdı','Mata izin verdi','Büyük hata'].includes(r.label)?'bad':r.loss_cp>40?'warn':'ok'
const num=r=>Math.ceil(r.ply/2)+(r.ply%2?'.':'...')
function Board({row,flip,show,best}){
 const b=new Chess(row.fen),alt=new Chess(row.fen).move(row.best),m=b.move(best?row.best:row.played)
 const cells=b.board().flat()
 function coord(square){let x=square.charCodeAt(0)-97,y=8-Number(square[1]);return flip?[7.5-x,7.5-y]:[x+.5,y+.5]}
 const [x,y]=coord(alt.from),[a,c]=coord(alt.to)
 return <div className="board">{seq(64).map(i=>{
 const j=flip?63-i:i,p=cells[j],file='abcdefgh'[j%8],rank=8-Math.floor(j/8)
 return <div key={i} className={'sq '+((i%8+Math.floor(i/8))%2?'dark ':'')+([m.from,m.to].includes(file+rank)?'lit':'')}>
 {i%8===0&&<small>{rank}</small>}{i>=56&&<small className="file">{file}</small>}
 {p&&React.cloneElement(pieces[p.color+p.type.toUpperCase()],{viewBox:'0 0 45 45'})}</div>
 })}{show&&!best&&row.best!==row.played&&<svg className="arrow" viewBox="0 0 8 8"><defs><marker id="tip" markerWidth="3" markerHeight="3" refX="2.4" refY="1.5" orient="auto"><path d="M0 0L3 1.5 0 3Z" fill="#058966"/></marker></defs><path d={`M${x} ${y} L${a} ${c}`} stroke="#058966" strokeWidth=".17" strokeLinecap="round" markerEnd="url(#tip)"/></svg>}</div>
}
function Graph({rows,i,go}){
 const pts=rows.map((r,j)=>[j*600/Math.max(1,rows.length-1),50-46*Math.tanh(score(r.played_score)/360)])
 const path='M'+pts.join(' L')
 return <svg className="chart" viewBox="0 0 600 100" preserveAspectRatio="none" onClick={e=>{const box=e.currentTarget.getBoundingClientRect();go(Math.round((e.clientX-box.left)/box.width*(rows.length-1)))}}>
 <path d={path+' V100 H0 Z'} fill="var(--area)"/><path d="M0 50H600" stroke="var(--muted)" strokeDasharray="5 6"/><path d={path} stroke="var(--accent)" strokeWidth="2" vectorEffect="non-scaling-stroke" fill="none"/>
 {i>=0&&<path d={'M'+pts[i][0]+' 0v100'} stroke="var(--ink)" strokeWidth="2"/>}
 {pts.map(([x,y],j)=>tone(rows[j])!=='ok'&&<ellipse key={j} cx={x} cy={y} rx="5" ry="6" fill={tone(rows[j])==='bad'?'#ff756a':'#f4b55b'}/>)}{i>=0&&<ellipse cx={pts[i][0]} cy={pts[i][1]} rx="7" ry="8" fill="var(--ink)"/>}</svg>
}
function App(){
 const [lang,setLang]=state(initialLanguage)
 const t=language(lang)
 useEffect(()=>applyLanguage(lang),[lang])

 const [home,showHome]=state(false)
 const [serial,reset]=state(0)
 const [games,set]=state([demo]),[g,select]=state(0),[i,index]=state(11),[flip,rotate]=state(true),[light,theme]=state(false),[show,hint]=state(true),[best,preview]=state(false),[error,msg]=state('')
 const game=games[g],history=React.useMemo(()=>historyFor(game.pgn),[game])
 const rows=React.useMemo(()=>timeline(history,game.rows),[game,history])
 const r=rows[i],list=useRef(),input=useRef()
 function go(j){index(Math.min(rows.length-1,Math.max(0,j)));preview(false)}
 function pick(gs,n){select(n);index(0);rotate(gs[n].color==='black');preview(false)}
 function load(data){
  const gs=latest(data)
  if(!gs.length)throw Error('No analyses')
  set(gs);pick(gs,0);reset(n=>n+1);showHome(true);msg(false)
 }
 useEffect(()=>{
  if(location.protocol!=='http:'||!['localhost','127.0.0.1'].includes(location.hostname))return
  fetch('/api/reviews').then(res=>{if(!res.ok)throw Error();return res.json()}).then(load).catch(()=>msg('api'))
 },[])
 async function open(e){
  const f=e.target.files[0];if(!f)return;e.target.value=''
  try{load(await read(f))}catch(e){console.error(e);msg(true)}
 }
 useEffect(()=>{let el=list.current.children[i];list.current.scrollTop=el.offsetTop-list.current.clientHeight/2+18},[i,g,home])
 useEffect(()=>{function key(e){if(home||e.target.tagName==='SELECT')return;if(e.key==='ArrowRight')go(i+1);if(e.key==='ArrowLeft')go(i-1)}window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)})

 const tr=lang==='tr'
 const own=game.rows
 const pct=n=>tr?'%'+t.format(n):t.format(n)+'%'
 const gameScore=pct(average(own))
 const other=tr?'Rakip hamlesi':'Opponent move'
 const unavailable=tr?'Bu hamle için kayıtlı motor analizi yok.':'No saved engine analysis for this move.'
 const info=positionInfo(r,best,history)
 const player=color=><div className="player"><span className={color}><ChessKing size={19}/></span><b>{game===demo&&color==='black'?t.opponents:game[color]}</b>{game[color+'_rating']}<Material info={info} color={color} tr={lang==='tr'}/> {game.color===color&&<em>{t.reviewed}</em>}</div>
 const button=(Icon,label,fn,off=false)=><button aria-label={label} title={label} onClick={fn} disabled={off}><Icon size={20}/></button>
 const cps=own.filter(x=>x.loss_cp!=null)
 const val=best?r.best_score:r.played_score
 return <div id="app" className={light?'light':''}>
 <header><nav><strong><ChessKnight size={31} strokeWidth={2.3}/>Alp<span>Mate</span></strong><div className="title">{games[0]!==demo&&<button className="home" onClick={()=>{showHome(!home);window.scrollTo(0,0)}}><ChartNoAxesCombined size={17}/>{home?(tr?'İncele':'Review'):(tr?'Ana sayfa':'Overview')}</button>}{!home&&<><div><label>{game===demo?t.demo:t.mode(game.time_class)+' / '+t.date(game.end_time)}</label>
 <h1>{game.white} <span>vs</span> {game===demo?t.opponents:game.black}</h1></div>
 {games.length>1&&<div className="select"><Layers size={16}/>{g+1} / {games.length} {t.games} <ChevronDown size={16}/><select aria-label={t.choose} value={g} onChange={e=>{pick(games,+e.target.value);e.target.blur()}}>{games.map((o,n)=><option key={n} value={n}>{o.white} – {o.black} · {t.mode(o.time_class)} · D{o.depth} · {t.date(o.end_time)}</option>)}</select></div>}</>}</div>
 <div className="spacer"/><div className="languages" role="group" aria-label={t.language}>
 {['en','tr'].map(code=><button key={code} lang={code} aria-label={code==='en'?'English':'Türkçe'} aria-pressed={code===lang} onClick={()=>setLang(code)}>{code.toUpperCase()}</button>)}
 </div>{button(light?Moon:Sun,t.theme,()=>theme(!light))}
 <input hidden ref={input} type="file" accept=".db,.sqlite,.sqlite3" onChange={open}/><button className="primary" onClick={()=>input.current.click()}><Database size={17}/>{t.open}</button></nav></header>
 <main>{error&&<p role="alert">{error==='api'?(tr?'Kayıtlı analiz okunamadı. alpmate.db konumunu kontrol et veya dosyayı seç.':'No reviews loaded. Check alpmate.db or open a database manually.'):t.error}</p>}
 <div hidden={!home}>{games[0]!==demo&&<Dashboard key={serial} games={games} onOpen={n=>{pick(games,n);showHome(false);window.scrollTo(0,0)}} tr={tr} t={t} pct={pct}/>}</div>
 <div className="layout" style={home?{display:'none'}:{}}><section className="left">
 {player(flip?'white':'black')}
 <div className="stage">
 {r.unscored?<div className="meter unavailable" title={unavailable}>–</div>:<Evaluation raw={val} flip={flip} color={game.color} tr={lang==='tr'}/>}
 <Board row={r} flip={flip} show={show} best={best}/>
 </div>
 {player(flip?'black':'white')}
 <div className="controls">{button(ArrowLeftRight,t.flip,()=>rotate(!flip))}<div className="spacer"/>{button(ChevronsLeft,t.first,()=>go(0),!i)}{button(ChevronLeft,t.prev,()=>go(i-1),!i)}<b>{i+1} / {rows.length}</b>{button(ChevronRight,t.next,()=>go(i+1),i===rows.length-1)}{button(ChevronsRight,t.last,()=>go(rows.length-1),i===rows.length-1)}<div className="spacer"/>{button(show?Eye:EyeOff,t.arrow,()=>hint(!show))}</div></section>
 <aside><article className="summary">
 <div className="row"><label>{tr?'ALPMATE DOĞRULUK':'ALPMATE ACCURACY'}</label><b className="percent">{gameScore}</b></div>
 <div className="track"><div style={{width:average(own)+'%'}}/></div>
 <div className="row muted"><span>{game===demo&&game.color==='black'?t.opponents:game[game.color]} · {own.length} {tr?'hamle':'moves'}</span><span>ACPL {cps.length?t.format(cps.reduce((a,b)=>a+b.loss_cp,0)/cps.length):'—'}</span></div>
 </article><article className="reviewCard"><div className="row"><label>{best?(tr?'ÖNERİ ÖNİZLEMESİ':'BEST MOVE PREVIEW'):t.review}</label><span className="muted">{t.depth} {game.depth}</span></div>
 {r.unscored?<div className="other">
 <div className="row hero"><h2>{num(r)} {r.played}</h2><b className="pill muted">{other}</b></div>
 <p>{unavailable}</p>
 {i<rows.length-1&&<button className="suggest" onClick={()=>go(i+1)}>{tr?'Yanıtı göster':'Show reply'} <ChevronRight size={16}/></button>}
 </div>:best?<><div className="row hero"><h2>{num(r)} {r.best}</h2><b className="pill ok">{t.best}</b></div>
 <div className="line">{t.afterBest} <b>{t.pretty(r.best_score)}</b> · {t.played} {r.played} <b>{t.pretty(r.played_score)}</b></div>
 <button className="suggest" onClick={()=>preview(false)}><RotateCcw size={17}/>{tr?'Oynanan hamleye dön':'Return to played move'} <b>{r.played}</b></button>
 <div className="variation">{r.recommended_line}</div></>:<><div className="row hero"><h2>{num(r)} {r.played}</h2><b className={'pill '+tone(r)}><Quality label={r.label}/>{t.label(r.label)}</b></div>
 <div className="line"><b>{pct(accuracy(r))}</b> · {r.loss_cp!=null?r.loss_cp+' '+t.loss:t.mate} · {best?t.afterBest:t.afterMove} <b>{t.pretty(val)}</b></div>
 <button className="suggest" onClick={()=>preview(!best)}>{best?<RotateCcw size={17}/>:<Star size={17}/>} {best?t.played:t.best} <b>{best?r.played:r.best}</b><ArrowUpRight size={18}/></button>
 <div className="variation">{r.recommended_line}</div></>}</article>
 <article className="graph"><div className="row"><label>{t.chart}</label><b>{game.color==='black'?t.black:t.white}</b></div>
 <Graph rows={own} i={own.indexOf(r)} go={j=>go(rows.indexOf(own[j]))}/>
 <div className="row muted"><span>{num(own[0])}</span><span>{tr?'Analiz edilen hamleler':'Analyzed moves'}</span><span>{num(own.at(-1))}</span></div></article>
 <article className="moves"><div className="row"><label>{t.moves}</label><span className="muted">{game.engine}</span></div><div ref={list} className="scroll">{rows.map((x,j)=><button key={j} onClick={()=>go(j)} className={i===j?'current':''}><span>{num(x)}</span><b>{x.played}</b>{x.unscored?<><small className="muted">{other}</small><b>–</b></>:<><small className={tone(x)}><Quality label={x.label}/>{t.label(x.label)}</small><b>{t.pretty(x.played_score)}</b></>}</button>)}</div></article></aside></div>
 <footer>AlpMate · {t.local} &nbsp; / &nbsp; {t.pieces} <a href="https://commons.wikimedia.org/wiki/Category:SVG_chess_pieces">Cburnett</a> · <a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a></footer></main></div>
}
createRoot(document.querySelector('#root')).render(<App/>)
