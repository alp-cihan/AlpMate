import io
import chess
import chess.pgn
import chess.engine

from pathlib import Path
from collections import Counter
from datetime import datetime
from statistics import mean

from database import get_connection
from alpmate import review


ENGINE_PATH = Path(__file__).with_name("stockfish.exe")


def get_latest_game(username):

    conn = get_connection()

    try:

        cursor = conn.execute("""

            SELECT
                white,
                black,
                white_rating,
                black_rating,
                pgn,
                end_time,
                url

            FROM games

            WHERE
                (LOWER(white) = ? OR LOWER(black) = ?)

                AND time_class = 'rapid'
                AND rated = 1

            ORDER BY end_time DESC

            LIMIT 1

        """, (username, username))

        return cursor.fetchone()

    finally:

        conn.close()


def analyze_latest_game(username, depth=15):

    data = get_latest_game(username)

    if data is None:

        print("No games found.")
        return

    (
        white,
        black,
        white_rating,
        black_rating,
        pgn,
        end_time,
        url
    ) = data

    color = "white" if white.lower() == username else "black"

    game = chess.pgn.read_game(io.StringIO(pgn))

    if game is None or game.errors:

        print("Invalid PGN.")
        return

    print("\n========== ALPMATE REVIEW ==========")

    print(f"White: {white} ({white_rating})")
    print(f"Black: {black} ({black_rating})")

    print("Your color:", color)
    print("Result:", game.headers["Result"])
    print("Date:", datetime.fromtimestamp(end_time))
    print("Game:", url)
    print("Depth:", depth)

    print("\nAnalyzing moves...\n")

    moves = []

    with chess.engine.SimpleEngine.popen_uci(
        str(ENGINE_PATH)
    ) as engine:

        for move in review(game, engine, depth, color):

            moves.append(move)

            loss = move["loss_cp"]

            loss_text = (
                f"{loss} cp"
                if loss is not None
                else "Mate"
            )

            print(
                f"{move['turn']} "
                f"{move['played']:<8} | "
                f"{move['label']:<20} | "
                f"{loss_text:<10} | "
                f"Best: {move['best']}"
            )

    losses = [
        move["loss_cp"]
        for move in moves
        if move["loss_cp"] is not None
    ]

    labels = Counter(
        move["label"]
        for move in moves
    )

    print("\n========== GAME REPORT ==========")

    print("Total moves:", len(moves))

    if losses:

        print(f"ACPL: {mean(losses):.2f}")

    print("\n===== MOVE CLASSIFICATION =====")

    for label, count in labels.most_common():

        print(f"{label}: {count}")

    critical_moves = [

        move for move in moves

        if (move["loss_cp"] or 0) > 90

        or move["label"] in (
            "Mata izin verdi",
            "Matı kaçırdı"
        )
    ]

    critical_moves.sort(

        key=lambda move: (
            move["loss_cp"] is None,
            move["loss_cp"] or 0
        ),

        reverse=True
    )

    print("\n===== TOP 3 CRITICAL MOVES =====")

    for move in critical_moves[:3]:

        print(
            f"\n{move['turn']} {move['played']}"
            f" — {move['label']}"
        )

        print("Best move:", move["best"])
        print("Your line:", move["played_line"])
        print("Best line:", move["recommended_line"])


if __name__ == "__main__":

    username = input("Chess.com username: ").strip().lower()

    analyze_latest_game(username, depth=15)