import React from 'react'
import {Chess} from 'chess.js'
import pieces from './pieces'
import {Star,Check,CheckCheck,AlertTriangle,OctagonX,HelpCircle,Target,Flag} from 'lucide-react'

const icons={'En iyi':Star,'Çok iyi':CheckCheck,'İyi':Check,'İsabetsiz':HelpCircle,
 'Hata':AlertTriangle,'Büyük hata':OctagonX,'Mat buldu':Target,'Mata izin verdi':Flag,'Matı kaçırdı':Flag}
export function Quality({label}){
 const Icon=icons[label]||Flag
 return <Icon aria-hidden="true" size={14} strokeWidth={2.4}/>
}

// Recover actual captures, including promotions and en passant, from the game history.
export function historyFor(pgn){
 const chess=new Chess()
 try {
   chess.loadPgn(pgn)
   return chess.history({verbose:true})
 } catch {return []}
}
const value={p:1,n:3,b:3,r:5,q:9,k:0}
export function positionInfo(row, best, history){
 const board=new Chess(row.fen)
 const before=board.fen()
 const move=board.move(best?row.best:row.played)
 const index=history.findIndex(m=>m.before===before)
 const captures=index<0?null:{w:[],b:[]}
 if(captures){
  for(const m of [...history.slice(0,index),move]){
    if(m.captured) captures[m.color].push(m.captured)
  }
 }
 let balance=0
 for(const p of board.board().flat()) if(p) balance+=(p.color==='w'?1:-1)*value[p.type]
 return {balance,captures}
}
export function Material({color,info,tr}){
 const white=color==='white', diff=info.balance*(white?1:-1)
 const taken=info.captures?.[color[0]]
 const names=tr?{p:'piyon',n:'at',b:'fil',r:'kale',q:'vezir'}:{p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen'}
 const desc=taken?((tr?'Alınan taşlar':'Captured pieces')+' · '+(taken.map(p=>names[p]).join(', ')||'–')):(tr?'Hamle geçmişi okunamadı':'Move history unavailable')
 return <div className="material">
  <div className="taken" title={desc} aria-label={desc}>
   {taken?[...taken].sort((a,b)=>value[a]-value[b]).map((p,i)=>React.cloneElement(pieces[(white?'b':'w')+p.toUpperCase()],{viewBox:'0 0 45 45',key:i})): '–'}
  </div>
  {diff>0&&<strong title={tr?'Materyal avantajı':'Material advantage'}>+{diff}</strong>}
 </div>
}
export function Evaluation({raw,flip,color,tr}){
 const mate=raw.includes('#')
 const player=mate?(raw.includes('-')?-1:1):Math.tanh(Number(raw)/360)
 const white=color==='white'?player:-player
 const lead=white>=0?'white':'black'
 const top=flip?'white':'black'
 const height=50+50*(flip?white:-white)
 const text=mate?'M'+raw.replace(/[^0-9]/g,''):(Math.abs(Number(raw))/100).toFixed(1).replace('.',tr?',':'.')
 const title=(white===0?(tr?'Eşit':'Equal'):lead==='white'?(tr?'Beyaz':'White'):(tr?'Siyah':'Black'))+' · '+text
 return <div className={'meter '+(flip?'flipped':'')} role="img" aria-label={title} title={title}>
   <div className="fill" style={{height:height+'%'}}/>
   <b className={lead===top?'top':'bottom'} style={{color:lead==='white'?'#171b20':'#fff'}}>{text}</b>
 </div>
}
