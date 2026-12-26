import requests
from datetime import datetime


BASE_URL = "https://api.chess.com/pub/player"

HEADERS = {
    "User-Agent": "AlpMate/0.2 (username: pashalp)"
}


def fetch_data(endpoint):

    url = f"{BASE_URL}/{endpoint}"

    response = requests.get(
        url,
        headers=HEADERS,
        timeout=15
    )

    response.raise_for_status()

    return response.json()


def get_player(username):

    return fetch_data(username)


def get_stats(username):

    return fetch_data(f"{username}/stats")


def get_archives(username):

    return fetch_data(f"{username}/games/archives")


if __name__ == "__main__":

    username = input("Chess.com username: ").strip().lower()

    player = get_player(username)
    stats = get_stats(username)
    archives = get_archives(username)

    print("\n===== ALPMATE v0.2 =====")

    print("Username:", player["username"])
    print("League:", player.get("league", "N/A"))

    joined = datetime.fromtimestamp(player["joined"])

    print("Joined:", joined.strftime("%d.%m.%Y"))

    print("\n===== RATINGS =====")

    game_modes = [
        "chess_rapid",
        "chess_blitz",
        "chess_bullet",
        "chess_daily"
    ]

    for mode in game_modes:

        if mode in stats:

            data = stats[mode]

            rating = data["last"]["rating"]
            best = data.get("best", {}).get("rating", "N/A")

            wins = data["record"]["win"]
            losses = data["record"]["loss"]
            draws = data["record"]["draw"]

            total = wins + losses + draws

            winrate = (wins / total) * 100 if total else 0

            print(f"\n{mode.upper()}")
            print(f"Current Rating: {rating}")
            print(f"Peak Rating: {best}")
            print(f"Games: {total}")
            print(f"Wins: {wins}")
            print(f"Losses: {losses}")
            print(f"Draws: {draws}")
            print(f"Win Rate: {winrate:.2f}%")

    print("\n===== GAME ARCHIVES =====")

    print("Available Months:", len(archives["archives"]))

    for archive in archives["archives"]:
        print(archive)