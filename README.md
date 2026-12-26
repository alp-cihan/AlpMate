# AlpMate

**Review a game. Replay a mistake. Try a better move.**

AlpMate is a local chess review and training app built by Alp Cihan Öztürk.
It imports completed games from Chess.com, analyzes your moves with Stockfish,
and turns missed opportunities into practice positions. The interface supports
English and Turkish.

## What you can do

- Replay both sides of a game, inspect the evaluation graph and compare your move with the engine line.
- Track ratings by time control, filter rated Rapid games and compare results across games.
- Practice up to ten positions per round. Ask for a hint, reveal the engine move or try it yourself.
- Resume interrupted batch analysis. Completed reviews are cached in SQLite.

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
