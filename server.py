"""AlpMate local dashboard. Only the saved reviews are served."""
from contextlib import closing
from pathlib import Path
import sqlite3
import webbrowser
import threading
import time
from urllib.request import urlopen
import uvicorn
from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from starlette.middleware.trustedhost import TrustedHostMiddleware

ROOT = Path(__file__).resolve().parent
DB = ROOT.parent / 'alpmate.db'
if not DB.is_file():
    DB = ROOT / 'alpmate.db'
app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
app.add_middleware(TrustedHostMiddleware, allowed_hosts=['localhost','127.0.0.1'])

@app.middleware("http")
async def local(request, call_next):
    response = await call_next(request)
    response.headers['Cache-Control'] = 'no-store'
    response.headers['X-Frame-Options'] = 'DENY'
    response.headers['Cross-Origin-Resource-Policy'] = 'same-origin'
    return response

@app.get('/')
def index():
    return FileResponse(ROOT / 'frontend' / 'AlpMate.html')

@app.get('/api/reviews')
def reviews():
    try:
        with closing(sqlite3.connect(DB.as_uri()+'?mode=ro', uri=True)) as db:
            db.row_factory=sqlite3.Row
            db.execute('BEGIN')
            games={r['id']:dict(r,rows=[]) for r in db.execute("""
              SELECT r.id,g.url,r.color,r.depth,r.engine,g.white,g.black,g.white_rating,
                     g.black_rating,g.time_class,g.rated,g.end_time,g.pgn
              FROM reviews r JOIN games g ON g.url=r.game_url
              ORDER BY g.end_time DESC,r.id DESC""")}
            for m in db.execute("""SELECT review_id,ply,fen,played,best,best_score,
                 played_score,loss_cp,label,recommended_line,played_line
                 FROM review_moves ORDER BY review_id,ply"""):
                if m['review_id'] in games:
                    games[m['review_id']]['rows'].append(dict(m))
            return [g for g in games.values() if g['rows']]
    except sqlite3.Error as error:
        raise HTTPException(503,'Check alpmate.db and batch_review.py') from error

def open_tab():
    url='http://127.0.0.1:8765/'
    for _ in range(40):
        try:
            with urlopen(url,timeout=1) as response:
                if response.status==200:
                    webbrowser.open(url)
                    return
        except OSError:
            time.sleep(.2)

if __name__=='__main__':
    print('Database:', DB)
    threading.Thread(target=open_tab,daemon=True).start()
    uvicorn.run(app,host='127.0.0.1',port=8765)
