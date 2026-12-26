// AlpMate 0.6. Scores already use the moving player's point of view.
// This sigmoid is a heuristic advantage index, not a calibrated win probability.
export function advantage(raw) {
  if (/^#[+-]?\d+$/.test(raw)) return raw.includes('-') || raw==='#0' ? 0 : 1
  if (!/^[+-]?\d+$/.test(raw)) throw Error('Unknown Stockfish score: '+raw)
  return 1/(1+Math.exp(-Number(raw)/180))
}
export function accuracy(row) {
  const loss=Math.max(0,advantage(row.best_score)-advantage(row.played_score))
  return 100*Math.exp(-5*loss)
}
export function average(rows){
  return rows.reduce((sum,row)=>sum+accuracy(row),0)/rows.length
}

// Join by ply AND position. Never attach a stale score to another move.
export function timeline(history, rows){
  if(!history.length) return rows
  const map=new Map(rows.map(r=>[r.ply,r]))
  const full=history.map(m=>{
    const ply=2*Number(m.before.split(' ')[5])-(m.color==='w'?1:0)
    const r=map.get(ply)
    return r && r.fen===m.before && r.played===m.san ? r :
      {ply,fen:m.before,played:m.san,best:m.san,unscored:true}
  })
  return full.filter(r=>!r.unscored).length===rows.length ? full : rows
}
