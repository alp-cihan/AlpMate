const key = 'alpmate.language'
export function initialLanguage() {
  try { return localStorage.getItem(key) === 'tr' ? 'tr' : 'en' }
  catch { return 'en' }
}
export function applyLanguage(lang) {
  document.documentElement.lang = lang
  document.title = 'AlpMate · ' + (lang === 'tr' ? 'Maç inceleme' : 'Game review')
  try { localStorage.setItem(key, lang) } catch { /* Session-only in restricted browsers */ }
}

// Keep the original SQLite classification for filtering and coloring.
const labels = {
 'En iyi':'Best', 'Çok iyi':'Excellent', 'İyi':'Good', 'İsabetsiz':'Inaccuracy',
 'Hata':'Mistake', 'Büyük hata':'Blunder', 'Matı kaçırdı':'Missed mate',
 'Mata izin verdi':'Allowed mate', 'Mat buldu':'Found mate',
 'Mat kaçınılmaz':'Forced mate', 'Daha derin analiz gerekli':'Needs deeper analysis'
}
export function language(lang) {
  const tr = lang === 'tr'
  const locale = tr ? 'tr-TR' : 'en-US'
  const decimal = new Intl.NumberFormat(locale, {minimumFractionDigits:2, maximumFractionDigits:2})
  const date = new Intl.DateTimeFormat(locale, {dateStyle:'medium'})
  return {
    format: n => decimal.format(n),
    date: seconds => date.format(seconds*1000),
    label: text => tr ? text : labels[text] ?? text,
    pretty: s => s.includes('#') ? s : (Number(s)>0?'+':'') + decimal.format(Number(s)/100),
    mode: mode => (tr ? {rapid:'Hızlı', blitz:'Yıldırım', daily:'Günlük', bullet:'Mermi'} :
      {rapid:'Rapid',blitz:'Blitz',daily:'Daily',bullet:'Bullet'})[mode] ?? mode,
    ...(tr ? {
      demo:'ÖRNEK MAÇ / OPERA PARTİSİ', opponents:'Dük & Kont', reviewed:'Analiz edilen',
      games:'maç', choose:'Maç seç', theme:'Temayı değiştir', open:'Veritabanı aç',
      error:'Dosya açılamadı. v0.5 ile analiz edilmiş alpmate.db dosyasını seç.',
      flip:'Tahtayı çevir', first:'İlk hamle', prev:'Önceki hamle', next:'Sonraki hamle',
      last:'Son hamle', arrow:'Öneri okunu aç veya kapat', review:'HAMLE İNCELEMESİ',
      depth:'Derinlik', loss:'cp kayıp', mate:'Mat değerlendirmesi',
      afterBest:'Öneri sonrası', afterMove:'Hamle sonrası', played:'Oynanan hamle', best:'En iyi hamle',
      chart:'AVANTAJ GRAFİĞİ', black:'Siyah açısından', white:'Beyaz açısından',
      moves:'HAMLELER', local:'Yerel inceleme', pieces:'Taşlar', language:'Dil'
    } : {
      demo:'SAMPLE GAME / THE OPERA GAME', opponents:'Duke & Count', reviewed:'Reviewed side',
      games:'games', choose:'Select game', theme:'Switch theme', open:'Open database',
      error:'Could not open the file. Choose an alpmate.db file with v0.5 reviews.',
      flip:'Flip board', first:'First move', prev:'Previous move', next:'Next move',
      last:'Last move', arrow:'Toggle suggestion arrow', review:'MOVE REVIEW',
      depth:'Depth', loss:'cp lost', mate:'Mate evaluation',
      afterBest:'After best move', afterMove:'After move', played:'Played move', best:'Best move',
      chart:'EVALUATION', black:'Black’s perspective', white:'White’s perspective',
      moves:'MOVES', local:'Local review', pieces:'Pieces', language:'Language'
    })
  }
}
