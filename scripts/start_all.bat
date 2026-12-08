@echo off
echo ====================================================
echo Launching Bengaluru Mobility Intelligence (Full-Stack)
echo ====================================================
cd /d "%~dp0\.."

start "Bengaluru Mobility - Backend (FastAPI)" cmd /c ".\venv\Scripts\python.exe -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --reload"

timeout /t 3 /nobreak >nul

start "Bengaluru Mobility - Frontend (Vite)" cmd /c "cd frontend && npm run dev"

echo.
echo Application successfully launched:
echo - Backend API & Docs: http://127.0.0.1:8000/docs
echo - Frontend Dashboard: http://localhost:3000
echo.
pause
