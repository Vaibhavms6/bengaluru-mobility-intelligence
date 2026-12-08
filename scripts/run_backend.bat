@echo off
echo ====================================================
echo Starting Bengaluru Mobility Intelligence - Backend
echo ====================================================
cd /d "%~dp0\.."
.\venv\Scripts\python.exe -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --reload
pause
