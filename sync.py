import requests

from chess_api import get_archives, HEADERS

from database import (
    create_tables,
    get_connection,
    save_game,
    get_game_count
)


def sync_games(username):

    create_tables()

    archives = get_archives(username)["archives"]

    print("\n===== ALPMATE SYNC =====")
    print("Player:", username)
    print("Available months:", len(archives))

    conn = get_connection()

    total_new = 0
    failed = 0

    try:

        for index, url in enumerate(archives, start=1):

            date = "/".join(url.split("/")[-2:])

            print(
                f"[{index}/{len(archives)}] "
                f"Downloading {date}...",
                end=" ",
                flush=True
            )

            try:

                response = requests.get(
                    url,
                    headers=HEADERS,
                    timeout=30
                )

                response.raise_for_status()

                games = response.json()["games"]

                new_games = 0

                with conn:

                    for game in games:

                        if game.get("rules") != "chess":
                            continue

                        if not game.get("pgn"):
                            continue

                        new_games += save_game(conn, game)

                total_new += new_games

                print(
                    f"{len(games)} games | "
                    f"{new_games} new"
                )

            except requests.RequestException as error:

                print("Download failed:", error)
                failed += 1

    finally:

        conn.close()

    print("\n===== SYNC REPORT =====")

    print("New games:", total_new)
    print("Total games:", get_game_count())
    print("Failed months:", failed)


if __name__ == "__main__":

    username = input("Chess.com username: ").strip().lower()

    sync_games(username)