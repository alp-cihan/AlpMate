@echo off
cd /d "%~dp0"
set "PY=python"
if exist "..\..\.venv\Scripts\python.exe" set "PY=..\..\.venv\Scripts\python.exe"
if exist "..\.venv\Scripts\python.exe" set "PY=..\.venv\Scripts\python.exe"
"%PY%" -c "import fastapi,uvicorn" 2>nul
if errorlevel 1 (
 "%PY%" -m pip install -r requirements-web.txt
 if errorlevel 1 goto failed
)
"%PY%" server.py
:failed
pause
