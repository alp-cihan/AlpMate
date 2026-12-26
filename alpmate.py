"""AlpMate 0.1.0 • Tamamlanmış klasik satranç maçlarını incele."""
import argparse
import json
import shutil
from pathlib import Path

import chess
import chess.engine
import chess.pgn


def load_game(path, number):
    with path.open(encoding="utf-8-sig") as stream:
        for _ in range(number):
            game = chess.pgn.read_game(stream)
            if game is None:
                raise ValueError("Bu numarada maç bulunamadı.")
    if game.errors or not game.variations or not game.board().is_valid():
        raise ValueError("PGN geçersiz veya hamle içermiyor.")
    if game.headers["Result"] not in ("1-0", "0-1", "1/2-1/2"):
        raise ValueError("Yalnızca sonucu belli, tamamlanmış maçları açabilirsin.")
    if type(game.board()) is not chess.Board or game.board().chess960:
        raise ValueError("Bu sürüm standart satrancı destekliyor.")
    return game


def classify(best, played, same):
    # Mat mesafesini piyon değerine dönüştürmek yanıltıcı olur.
    if same:
        return "En iyi", 0 if not best.is_mate() else None
    if best.is_mate() or played.is_mate():
        if played.is_mate() and played.mate() <= 0:
            if best.is_mate() and best.mate() <= 0:
                return "Mat kaçınılmaz", None
            return "Mata izin verdi", None
        if played.is_mate():
            return "Mat buldu", None
        if best.mate() > 0:
            return "Matı kaçırdı", None
        return "Daha derin analiz gerekli", None

    loss = max(0, best.score() - played.score())
    for limit, label in [(15, "Çok iyi"), (40, "İyi"), (90, "İsabetsiz"), (200, "Hata")]:
        if loss <= limit:
            return label, loss
    return "Büyük hata", loss


def review_move(engine, board, move, depth):
    # Aynı konumdan iki arama. İkincisinde ilk hamleyi biz belirliyoruz.
    limit = chess.engine.Limit(depth=depth)
    best = engine.analyse(board, limit)
    choice = best["pv"][0]
    same = choice == move
    actual = best if same else engine.analyse(board, limit, root_moves=[move])
    side = board.turn
    a, b = (info["score"].pov(side) for info in (best, actual))
    label, loss = classify(a, b, same)
    return dict(
        turn=str(board.fullmove_number) + ("." if side else "..."),
        color="white" if side else "black", fen=board.fen(),
        played=board.san(move), best=board.san(choice),
        best_score=str(a), played_score=str(b), loss_cp=loss, label=label,
        recommended_line=board.variation_san(best["pv"][:6]),
        played_line=board.variation_san(actual["pv"][:6]),
    )


def review(game, engine, depth, color):
    board = game.board()
    for move in game.mainline_moves():
        if color == "both" or board.turn == (color == "white"):
            yield review_move(engine, board, move, depth)
        board.push(move)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pgn", type=Path, nargs="?", default=Path(__file__).with_name("demo.pgn"))
    parser.add_argument("--game", type=int, default=1, help="PGN içindeki maç numarası")
    parser.add_argument("--depth", type=int, default=12)
    parser.add_argument("--color", choices=["white", "black", "both"], default="both")
    parser.add_argument("--engine", help="Stockfish çalıştırılabilir dosyasının yolu")
    parser.add_argument("--json", type=Path, help="Yeni bir JSON raporu oluştur")
    args = parser.parse_args()
    if args.game < 1 or args.depth < 1:
        parser.error("Maç numarası ve derinlik pozitif olmalı.")
    local = Path(__file__).with_name("stockfish.exe")
    exe = args.engine or (str(local.resolve()) if local.exists() else shutil.which("stockfish"))
    if not exe:
        parser.error("Stockfish bulunamadı. --engine ile motor yolunu ver.")
    try:
        game = load_game(args.pgn, args.game)
        print(f"AlpMate 0.1 • {game.headers['White']} – {game.headers['Black']} • {game.headers['Result']}")
        rows = []
        with chess.engine.SimpleEngine.popen_uci(exe) as engine:
            name = engine.id.get("name", "UCI")
            print(f"{name} • Derinlik {args.depth}")
            for r in review(game, engine, args.depth, args.color):
                rows.append(r)
                loss = "" if r["loss_cp"] is None else f" | {r['loss_cp']} cp"
                print(f"{r['turn']} {r['played']} | {r['label']}{loss} | Öneri {r['best']}", flush=True)
        critical = [r for r in rows if (r["loss_cp"] or 0) > 40 or
                    r["label"] in ("Mata izin verdi", "Matı kaçırdı")]
        critical.sort(key=lambda r: (r["loss_cp"] is None, r["loss_cp"] or 0), reverse=True)
        print(f"\n{len(rows)} hamle incelendi • {len(critical)} kritik karar")
        for r in critical[:3]:
            print(f"\n{r['turn']} {r['played']} — {r['label']}")
            print("  Oynanan hamleyle", r["played_line"])
            print("  Motorun önerisi ", r["recommended_line"])
        if args.json:
            with args.json.open("x", encoding="utf-8") as out:
                json.dump(dict(engine=name, depth=args.depth, moves=rows), out, indent=2, ensure_ascii=False)
    except (OSError, ValueError, chess.engine.EngineError, TimeoutError) as error:
        parser.error(str(error))


if __name__ == "__main__":
    main()
