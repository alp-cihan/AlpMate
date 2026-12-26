"""AlpMate 0.5 | python batch_review.py pashalp --depth 15 [--limit 1]

Aynı klasörde alpmate.py, alpmate.db ve stockfish.exe bulunmalı.
Yalnızca seçilen oyuncunun tamamlanmış standart oyunlarını inceler.
"""
import argparse
from contextlib import closing
import hashlib
import io
from pathlib import Path
import sqlite3

import chess
import chess.engine
import chess.pgn

from alpmate import review

ROOT = Path(__file__).resolve().parent
VERSION = "0.5"
SCHEMA = """
CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY,
    game_url TEXT NOT NULL REFERENCES games(url),
    color TEXT NOT NULL,
    depth INTEGER NOT NULL,
    engine TEXT NOT NULL,
    version TEXT NOT NULL,
    pgn_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(game_url, color, depth, engine, version, pgn_hash)
);
CREATE TABLE IF NOT EXISTS review_moves (
    review_id INTEGER NOT NULL REFERENCES reviews(id) ON DELETE CASCADE,
    ply INTEGER NOT NULL,
    fen TEXT NOT NULL,
    played TEXT NOT NULL,
    best TEXT NOT NULL,
    best_score TEXT NOT NULL,
    played_score TEXT NOT NULL,
    loss_cp INTEGER,
    label TEXT NOT NULL,
    recommended_line TEXT NOT NULL,
    played_line TEXT NOT NULL,
    PRIMARY KEY(review_id, ply)
);
"""
LOOKUP = """SELECT id FROM reviews WHERE game_url=? AND color=? AND depth=?
            AND engine=? AND version=? AND pgn_hash=?"""


def parse_game(text):
    game = chess.pgn.read_game(io.StringIO(text))
    if not game or game.errors or not game.variations:
        raise ValueError("Eksik veya hatalı PGN")
    if game.headers.get("Result") not in ("1-0", "0-1", "1/2-1/2"):
        raise ValueError("Sonuç bilgisi eksik")
    board = game.board()
    if type(board) is not chess.Board or board.chess960 or not board.is_valid():
        raise ValueError("Geçersiz veya standart dışı konum")
    return game


def save(db, key, rows):
    # Motor çalışırken yazma kilidi alma. Bir maçın tüm satırlarını birlikte kaydet.
    with db:
        db.execute("""INSERT INTO reviews(game_url,color,depth,engine,version,pgn_hash)
                      VALUES(?,?,?,?,?,?) ON CONFLICT DO NOTHING""", key)
        rid = db.execute(LOOKUP, key).fetchone()[0]
        db.executemany("""
            INSERT INTO review_moves
            (review_id,ply,fen,played,best,best_score,played_score,loss_cp,
             label,recommended_line,played_line)
            VALUES(:rid,:ply,:fen,:played,:best,:best_score,:played_score,:loss_cp,
                   :label,:recommended_line,:played_line)
            ON CONFLICT(review_id,ply) DO NOTHING
        """, (dict(row, rid=rid) for row in rows))
    return rid


def analyze(db, engine, game_row, user, depth):
    url, white, black, pgn = game_row
    side = "white" if white.lower() == user else "black"
    if not pgn:
        raise ValueError("PGN yok")
    fingerprint = hashlib.sha256(pgn.encode()).hexdigest()
    key = (url, side, depth, engine.id["name"], VERSION, fingerprint)
    previous = db.execute(LOOKUP, key).fetchone()
    if previous:
        return previous[0], False

    game = parse_game(pgn)
    rows = []
    for row in review(game, engine, depth, side):
        # FEN hamleden önceki konumdur. 1.e4 = ply 1, 1...e5 = ply 2.
        row["ply"] = chess.Board(row["fen"]).ply() + 1
        rows.append(row)
    if not rows:
        raise ValueError("Oyuncuya ait hamle bulunamadı")
    return save(db, key, rows), True


def batch(db, engine, args):
    db.execute("PRAGMA foreign_keys=ON")
    games = db.execute("""
        SELECT url,white,black,pgn FROM games
        WHERE (lower(white)=? OR lower(black)=?)
        AND (?='all' OR time_class=?) AND (?=0 OR rated=1)
        ORDER BY end_time DESC, url LIMIT ?
    """, (args.user, args.user, args.mode, args.mode, args.rated, args.limit or -1)).fetchall()
    if not games:
        raise ValueError("Bu oyuncu ve filtreler için maç bulunamadı.")
    db.executescript(SCHEMA)
    print(f"{engine.id['name']} | Derinlik {args.depth} | {len(games)} maç", flush=True)
    new = cached = errors = total = count = loss = 0
    for i, game in enumerate(games, 1):
        print(f"[{i}/{len(games)}] {game[1]} - {game[2]}", end=" | ", flush=True)
        try:
            rid, fresh = analyze(db, engine, game, args.user, args.depth)
        except (ValueError, IndexError, KeyError) as exc:
            errors += 1
            print(f"Atlandı ({exc}) {game[0]}")
            continue
        n, k, cp = db.execute("""SELECT count(*),count(loss_cp),coalesce(sum(loss_cp),0)
                                 FROM review_moves WHERE review_id=?""", (rid,)).fetchone()
        new += int(fresh)
        cached += int(not fresh)
        total += n
        count += k
        loss += cp
        avg = f"{cp/k:.2f}" if k else "—"
        print(f"{'Yeni' if fresh else 'Kayıtlı'} | {n} hamle | ACPL {avg}", flush=True)
    print(f"Yeni {new} | Kayıtlı {cached} | Atlanan {errors} | Hamle {total}")
    if count:
        print(f"ACPL {loss/count:.2f} ({count} sayısal hamle, mat skorları hariç)")
    return int(errors > 0)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("user", type=str.lower)
    parser.add_argument("--depth", type=int, default=15)
    parser.add_argument("--limit", type=int, help="En yeni N maçı seç")
    parser.add_argument("--mode", choices=["all","rapid","blitz","daily"], default="all")
    parser.add_argument("--rated", action="store_true")
    parser.add_argument("--engine", type=Path, default=ROOT / "stockfish.exe")
    args = parser.parse_args()
    if args.depth < 1 or (args.limit is not None and args.limit < 1):
        parser.error("Derinlik ve maç sayısı pozitif olmalı.")
    try:
        # mode=rw yanlış dizinde boş bir veritabanı açılmasını önler.
        uri = (ROOT / "alpmate.db").as_uri() + "?mode=rw"
        with closing(sqlite3.connect(uri, uri=True, timeout=15)) as db:
            with chess.engine.SimpleEngine.popen_uci(str(args.engine.resolve())) as engine:
                return batch(db, engine, args)
    except KeyboardInterrupt:
        print("\nDurduruldu. Tamamlanan maçlar kayıtlı. Aynı komutla devam edebilirsin.")
        return 130
    except (OSError, ValueError, sqlite3.Error, chess.engine.EngineError) as exc:
        parser.error(f"{exc} | alpmate.db ve motor yolunu kontrol et.")


if __name__ == "__main__":
    raise SystemExit(main())
