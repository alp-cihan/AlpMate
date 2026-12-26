import React,{useState,useRef} from 'react'
import {Chess} from 'chess.js'
import {Target,X,Lightbulb,ChevronRight} from 'lucide-react'
import pieces from './pieces'
import {accuracy} from './accuracy.mjs'

function candidates(entries){
 const seen=new Set(), out=[]
 for(const game of entries)for(const r of game.rows){
  if(r.played===r.best||!(r.loss_cp>90||['Mata izin verdi','Matı kaçırdı'].includes(r.label)))continue
  const key=r.fen.split(' ').slice(0,4).join(' ')
  if(seen.has(key))continue
  try{
   const b=new Chess(r.fen)
   const target=b.move(r.best)
   if(!target||target.color!==game.color[0])continue
   out.push({r,game,target,rank:accuracy(r)})
   seen.add(key)
  }catch{continue}
 }
 return out.sort((a,b)=>a.rank-b.rank)
}
export default function Practice({entries,tr,t}){
 const dialog=useRef(null)
 const [deck,set]=useState([]),[i,step]=useState(0),[solved,add]=useState(0)
 const [done,finish]=useState(false)
 const pool=React.useMemo(()=>candidates(entries),[entries])
 function start(){
  const draw=pool.slice(),picks=[]
  while(draw.length&&picks.length<10){
   const j=Math.floor(Math.random()**2*draw.length)
   picks.push(draw.splice(j,1)[0])
  }
  set(picks);step(0);add(0);finish(false)
  if(!dialog.current.open)dialog.current.showModal()
 }
 return <>
 <button className="train" disabled={!pool.length} onClick={start}><Target size={16}/>{tr?'Antrenman':'Practice'} · {pool.length}</button>
 <dialog className="session" ref={dialog} onClose={()=>set([])}>
 <div className="row"><label>AlpMate / {tr?'Antrenman':'Practice'} · {Math.min(i+1,deck.length)} / {deck.length}</label>
 <button aria-label={tr?'Kapat':'Close'} onClick={()=>dialog.current.close()}><X size={19}/></button></div>
 {done?<article><h2>{solved} / {deck.length}</h2><p>{tr?'İlk denemede ipucusuz bulduğun motor hamlesi':'Engine moves found on your first try without hints'}</p>
 <button className="primary" onClick={start}>{tr?'Yeni tur':'New round'}</button></article>:
 deck[i]&&<Exercise key={i} item={deck[i]} tr={tr} t={t} next={first=>{
 if(first)add(n=>n+1)
 if(i+1===deck.length)finish(true);else step(i+1)
 }}/>}
 </dialog>
 </>
}

function Exercise({item,tr,t,next}){
 const {r,game,target}=item
 const [from,pick]=useState(''),[hint,guide]=useState(false),[promo,promote]=useState('')
 const [answer,reveal]=useState(null),[illegal,warn]=useState(false)
 const b=new Chess(r.fen),black=b.turn()==='b'
 const options=from?b.moves({square:from,verbose:true}):[]
 const visible=answer&&b.move(answer.move)
 function play(to,promotion){
  const legal=options.filter(m=>m.to===to)
  if(!legal.length){warn(true);return}
  if(legal.length>1&&!promotion){promote(to);return}
  const move=legal.find(m=>!promotion||m.promotion===promotion)
  const correct=move.san===target.san||move.san.endsWith('#')
  reveal({move:move.san,correct,first:correct&&!hint})
  pick('');promote('')
 }
 function click(sq){
  if(answer)return
  warn(false);promote('')
  if(b.get(sq)?.color===b.turn())pick(sq===from?'':sq)
  else if(from)play(sq)
 }
 const turn=black?(tr?'Siyah oynar':'Black to move'):(tr?'Beyaz oynar':'White to move')
 return <div className="exercise">
 <div className="board">{Array.from({length:64},(_,idx)=>{
 const j=black?63-idx:idx,file='abcdefgh'[j%8],rank=8-Math.floor(j/8),sq=file+rank,p=b.get(sq)
 const mark=sq===from||(!answer&&hint&&sq===target.from)||visible&&[visible.to,visible.from].includes(sq)
 return <button key={sq} disabled={!!answer} aria-label={sq} onClick={()=>click(sq)}
 className={'sq '+((idx%8+Math.floor(idx/8))%2?'dark ':'')+(mark?'lit ':'')+(options.some(m=>m.to===sq)?'legal':'')}>
 {idx%8===0&&<small>{rank}</small>}{idx>=56&&<small className="file">{file}</small>}
 {p&&React.cloneElement(pieces[p.color+p.type.toUpperCase()],{viewBox:'0 0 45 45'})}
 </button>})}</div>
 <div className="lesson" aria-live="polite">
 <span className="muted">{game.white} vs {game.black} · {t.date(game.end_time)}</span>
 <h2>{answer?(answer.skip?(tr?'Çözüm':'Solution'):answer.correct?(tr?'Buldun!':'Solved!'):(tr?'Karşılaştır':'Compare')):turn}</h2>
 {!answer?<><p>{tr?'En iyi hamleyi bul. Önce taşı, sonra hedef kareyi seç.':'Find the best move. Select a piece, then its destination.'}</p>
 {illegal&&<p className="warn">{tr?'Bu hamle geçersiz.':'Illegal move.'}</p>}
 {promo?<div className="row">{['q','r','b','n'].map(p=><button className="primary" key={p} onClick={()=>play(promo,p)}>{p.toUpperCase()}</button>)}</div>:<>
 <button className="suggest" onClick={()=>guide(true)}><Lightbulb size={16}/>{hint?target.from:(tr?'İpucu':'Hint')}</button>
 <button onClick={()=>reveal({move:r.best,skip:true})}>{tr?'Çözümü göster':'Show solution'}</button></>}</>:<>
 {!answer.skip&&<p>{tr?'Denemen':'Your try'} · <b>{answer.move}</b></p>}
 <p>{t.played} · {r.played} ({t.pretty(r.played_score)})</p>
 <p className="ok">{t.best} · {r.best} ({t.pretty(r.best_score)})</p>
 <p>{r.recommended_line}</p>
 {!answer.correct&&!answer.skip&&<small>{tr?'Farklı bir hamle seçtin. Diğer seçenekler ayrıca analiz edilmedi.':'Your move differs. Alternatives were not evaluated separately.'}</small>}
 <button className="primary" onClick={()=>next(answer.first)}>{tr?'Devam':'Continue'}<ChevronRight size={16}/></button>
 </>}
 </div></div>
}
