from database import get_connection
from datetime import datetime


def player_report(username):

    conn = get_connection()

    try:

        cursor = conn.execute("""

            SELECT
                white,
                black,
                white_rating,
                black_rating,
                white_result,
                black_result,
                time_class,
                end_time,
                rated

            FROM games

            WHERE LOWER(white) = ?
               OR LOWER(black) = ?

            ORDER BY end_time ASC

        """, (username, username))

        games = cursor.fetchall()

    finally:
        conn.close()

    print("\n========== ALPMATE ANALYTICS ==========")

    print("Player:", username)
    print("Total Games:", len(games))

    white_games = 0
    black_games = 0

    white_wins = 0
    black_wins = 0

    wins = 0
    losses = 0
    draws = 0

    rated_games = 0
    unrated_games = 0

    best_victory = 0
    best_opponent = None

    highest_rating = 0
    peak_date = None

    win_streak = 0
    loss_streak = 0

    max_win_streak = 0
    max_loss_streak = 0

    for game in games:

        (
            white,
            black,
            white_rating,
            black_rating,
            white_result,
            black_result,
            time_class,
            end_time,
            rated
        ) = game

        if rated:
            rated_games += 1
        else:
            unrated_games += 1

        if white.lower() == username:

            color = "white"
            white_games += 1

            my_rating = white_rating
            opponent = black
            opponent_rating = black_rating
            result = white_result
            opponent_result = black_result

        else:

            color = "black"
            black_games += 1

            my_rating = black_rating
            opponent = white
            opponent_rating = white_rating
            result = black_result
            opponent_result = white_result

        if (
            time_class == "rapid"
            and rated
            and my_rating is not None
            and my_rating > highest_rating
        ):

            highest_rating = my_rating
            peak_date = datetime.fromtimestamp(end_time)

        if result == "win":

            wins += 1

            win_streak += 1
            loss_streak = 0

            max_win_streak = max(
                max_win_streak,
                win_streak
            )

            if color == "white":
                white_wins += 1
            else:
                black_wins += 1

            if (
                opponent_rating is not None
                and opponent_rating > best_victory
            ):

                best_victory = opponent_rating
                best_opponent = opponent

        elif opponent_result == "win":

            losses += 1

            loss_streak += 1
            win_streak = 0

            max_loss_streak = max(
                max_loss_streak,
                loss_streak
            )

        else:

            draws += 1

            win_streak = 0
            loss_streak = 0

    def percentage(value, total):

        return value / total * 100 if total else 0

    print("\n===== GENERAL =====")

    print("Rated Games:", rated_games)
    print("Unrated Games:", unrated_games)

    print("Wins:", wins)
    print("Losses:", losses)
    print("Draws:", draws)

    print(
        f"Win Rate: {percentage(wins, len(games)):.2f}%"
    )

    print("\n===== COLOR PERFORMANCE =====")

    print("White Games:", white_games)
    print("Black Games:", black_games)

    print(
        f"White Win Rate: "
        f"{percentage(white_wins, white_games):.2f}%"
    )

    print(
        f"Black Win Rate: "
        f"{percentage(black_wins, black_games):.2f}%"
    )

    print("\n===== RECORDS =====")

    print("Highest Recorded Rapid Rating:", highest_rating)

    if peak_date:
        print("Peak Date:", peak_date.strftime("%d.%m.%Y"))

    print("Strongest Opponent Defeated:", best_opponent)
    print("Opponent Rating:", best_victory)

    print("Longest Winning Streak:", max_win_streak)
    print("Longest Losing Streak:", max_loss_streak)


if __name__ == "__main__":

    username = input("Chess.com username: ").strip().lower()

    player_report(username)