@echo off
cd /d "%~dp0"
if not exist stockfish.exe (
  echo Stockfish dosyasini stockfish.exe adiyla bu klasore koy.
  pause
  exit /b 1
)
if not exist .venv\Scripts\python.exe py -3 -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt && .venv\Scripts\python.exe alpmate.py %*
pause
