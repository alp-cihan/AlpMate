import sqlite3
from pathlib import Path


DB_PATH = Path(__file__).with_name("alpmate.db")


def get_connection():

    return sqlite3.connect(DB_PATH)


def create_tables():

    conn = get_connection()

    try:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS games (

                url TEXT PRIMARY KEY,

                white TEXT NOT NULL,
                black TEXT NOT NULL,

                white_rating INTEGER,
                black_rating INTEGER,

                white_result TEXT,
                black_result TEXT,

                time_class TEXT,
                time_control TEXT,

                end_time INTEGER,
                rated INTEGER,

                pgn TEXT,
                opening TEXT,

                analyzed INTEGER DEFAULT 0

            )
        """)

        conn.commit()

    finally:
        conn.close()


def save_game(conn, game):

    cursor = conn.execute("""

        INSERT INTO games (

            url,
            white,
            black,
            white_rating,
            black_rating,
            white_result,
            black_result,
            time_class,
            time_control,
            end_time,
            rated,
            pgn,
            opening

        )

        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)

        ON CONFLICT(url) DO NOTHING

    """, (

        game["url"],

        game["white"]["username"],
        game["black"]["username"],

        game["white"].get("rating"),
        game["black"].get("rating"),

        game["white"].get("result"),
        game["black"].get("result"),

        game.get("time_class"),
        game.get("time_control"),

        game.get("end_time"),
        int(game.get("rated", False)),

        game.get("pgn"),
        game.get("eco")

    ))

    return cursor.rowcount


def get_game_count():

    conn = get_connection()

    try:
        result = conn.execute(
            "SELECT COUNT(*) FROM games"
        ).fetchone()

        return result[0]

    finally:
        conn.close()


if __name__ == "__main__":

    create_tables()

    print("Database created successfully.")
    print("Total games:", get_game_count())