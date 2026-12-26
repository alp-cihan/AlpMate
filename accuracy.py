"""AlpMate 0.6 • python accuracy.py pashalp --depth 15 [--mode rapid --rated]"""
import argparse
from contextlib import closing
from pathlib import Path
import sqlite3
from math import exp
from statistics import fmean


def advantage(raw):
    if raw.startswith('#'):
        return 0.0 if '-' in raw or raw == '#0' else 1.0
    cp = int(raw)
    return 1 / (1 + exp(-cp / 180))


def accuracy(best, played):
    loss = max(0, advantage(best) - advantage(played))
    return 100 * exp(-5 * loss)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('user', type=str.lower)
    p.add_argument('--depth', type=int, default=15)
    p.add_argument('--mode', default='all', choices=['all', 'rapid', 'blitz', 'daily', 'bullet'])
    p.add_argument('--rated', action='store_true')
    p.add_argument('--db', type=Path, default=Path(__file__).with_name('alpmate.db'))
    args = p.parse_args()
    query = """
    WITH selected AS (
        SELECT r.id, g.white, g.black, g.end_time, r.engine,
               row_number() OVER (PARTITION BY r.game_url,r.color ORDER BY r.id DESC) AS priority
        FROM reviews r JOIN games g ON r.game_url=g.url
        WHERE lower(CASE r.color WHEN 'white' THEN g.white ELSE g.black END)=?
          AND r.depth=? AND (?='all' OR g.time_class=?) AND (?=0 OR g.rated=1)
    )
    SELECT s.id,s.white,s.black,m.best_score,m.played_score,s.engine
    FROM selected s JOIN review_moves m ON m.review_id=s.id
    WHERE s.priority=1 ORDER BY s.end_time DESC,s.id DESC,m.ply
    """
    games = {}
    try:
        with closing(sqlite3.connect(args.db.resolve().as_uri()+'?mode=ro', uri=True)) as db:
            for rid,w,b,best,played,engine in db.execute(query, (args.user,args.depth,args.mode,args.mode,args.rated)):
                games.setdefault((rid,w,b,engine),[]).append(accuracy(best,played))
    except sqlite3.Error as exc:
        p.error(str(exc))
    if not games:
        p.error('Bu oyuncu ve derinlik için kayıtlı analiz yok.')
    for (_,w,b,engine),scores in games.items():
        print(f'{fmean(scores):6.2f}% | {len(scores):3} hamle | {w} - {b} | {engine}')
    moves = [v for scores in games.values() for v in scores]
    print(f'\n{len(games)} maç | {len(moves)} hamle | D{args.depth}')
    print(f'Hamle ortalaması  {fmean(moves):.2f}%')
    print(f'Maç ortalaması    {fmean(map(fmean,games.values())):.2f}%')


if __name__ == '__main__':
    main()
