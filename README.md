![AlpMate — Chess analysis and training](docs/images/banner.png)

![Python 3.10+](https://img.shields.io/badge/Python-3.10%2B-bfee82?style=flat-square&labelColor=202828)
![FastAPI](https://img.shields.io/badge/FastAPI-202828?style=flat-square&logo=fastapi&logoColor=bfee82)
![React](https://img.shields.io/badge/React-202828?style=flat-square&logo=react&logoColor=bfee82)
![SQLite](https://img.shields.io/badge/SQLite-202828?style=flat-square&logo=sqlite&logoColor=bfee82)
![Stockfish](https://img.shields.io/badge/Engine-Stockfish-bfee82?style=flat-square&labelColor=202828)

**Which move would you play if you got a second chance?** AlpMate turns your completed Chess.com games into a personal chess workbook. Stockfish analyzes your moves on your computer. You can then replay a critical position, try a different move and compare it with the engine line.

[Windows setup](#quick-start-on-windows) · [Scoring](#how-to-read-the-numbers) · [Release notes](docs/v0.9.0.md) · English / Türkçe

## Game review

In the Opera Game, Black played **9...b5**. The green arrow shows **9...Qc7**, the alternative found at depth 10. Select **Best move** to see the resulting position, then switch back to compare.

![AlpMate reviewing Black’s ninth move in the Opera Game](docs/images/review.png)

## From results to practice

| Find a game | Replay a mistake |
| --- | --- |
| [![Performance dashboard](docs/images/dashboard.png)](docs/images/dashboard.png) | [![Practice position with Black to move](docs/images/practice.png)](docs/images/practice.png) |
| Filter by player, depth or rated Rapid. Select a point on the rating chart to open the game. | Try up to ten positions from the filtered games. Select a piece and its destination, or ask for a hint. |

The dashboard and practice screenshots use illustrative data. Click either image for a larger view.

## Quick start on Windows

Use Python 3.10 or newer and a current Node.js LTS installation with npm.
Run these PowerShell commands from the repository root.

### 1. Build the interface

```powershell
Set-Location frontend
npm.cmd ci
npm.cmd run build
Start-Process .\AlpMate.html
Set-Location ..
```

The standalone page includes a sample game. You can explore it without a Chess.com account or a local engine. Rebuild after editing the React source.

### 2. Set up Python and Stockfish

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt -r requirements-web.txt
```

Download [Stockfish](https://stockfishchess.org/download/) separately.
Place the extracted engine executable at `stockfish.exe` in the repository root.

```powershell
.\.venv\Scripts\python.exe alpmate.py demo.pgn --depth 12
```

### 3. Review your games

```powershell
.\.venv\Scripts\python.exe sync.py
$userName = Read-Host "Enter the same Chess.com username"
.\.venv\Scripts\python.exe batch_review.py $userName --depth 15 --limit 1
.\.venv\Scripts\python.exe server.py
```

Open [the local dashboard](http://127.0.0.1:8765) if it does not open automatically.
Stop the server with Ctrl+C. To process the rest of the archive and see the summary, run the following commands in the same terminal.

```powershell
.\.venv\Scripts\python.exe batch_review.py $userName --depth 15
.\.venv\Scripts\python.exe accuracy.py $userName --depth 15
.\.venv\Scripts\python.exe server.py
```

## How to read the numbers

**ACPL** is the average loss in centipawns for moves with numeric scores. Mate scores are excluded.

**AlpMate Accuracy** is an experimental metric. A sigmoid maps a centipawn score to an advantage index. The drop between the engine's best move and the played move determines the move score. Forced wins and losses map to the ends of the scale.

```text
advantage(cp) = 1 / (1 + exp(-cp / 180))
drop = max(0, advantage(best) - advantage(played))
accuracy = 100 * exp(-5 * drop)
```

The constants are heuristic. Scores can stay high in heavily one-sided games.
The metric is uncalibrated and should not be interpreted as a win probability or compared directly with Chess.com accuracy.
The move average weights every reviewed move equally. The game average gives every game equal weight.

## Architecture

| Component | Responsibility |
| --- | --- |
| Python and python-chess | PGN parsing, legal moves and Stockfish communication |
| SQLite | Game archive, reviews and position history |
| FastAPI and Uvicorn | Local dashboard and saved review API |
| React, chess.js and esbuild | Board, history, statistics and practice |

## Limitations and privacy

- Use AlpMate for completed games. Only the selected player's moves receive engine scores.
- Practice checks the stored engine choice and immediate checkmates. Other viable moves are not independently evaluated.
- Sync contacts the public Chess.com API. Stockfish analysis runs on your machine.
- The server listens on loopback. It checks for `alpmate.db` in the parent directory before trying the project root. Avoid keeping two different copies in those locations.
- Keep your database, exported games, engine binaries and personal configuration out of version control.

## Tests

```powershell
.\.venv\Scripts\python.exe -m unittest discover -v
```

## Credits

[Stockfish](https://stockfishchess.org/) · [python-chess](https://python-chess.readthedocs.io/) · [Chess.com](https://www.chess.com/) · [chess.js](https://github.com/jhlywa/chess.js)

Chess piece artwork by Cburnett under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).
See [third-party notices](frontend/NOTICES.txt) for attribution and dependency licenses.

Built by [Alp Cihan Öztürk](https://github.com/alp-cihan).
