@echo off
title Tani Project Starter
echo ===================================================
echo               STARTING TANI PROJECT
echo ===================================================
echo.

:: Check Backend Dependencies
if not exist "backend\node_modules" (
    echo [!] Backend dependencies node_modules not found.
    echo [*] Running 'npm install' in backend...
    cd backend
    call npm install
    cd ..
) else (
    echo [OK] Backend dependencies are already installed.
)

:: Check Frontend Dependencies
if not exist "frontend\node_modules" (
    echo [!] Frontend dependencies node_modules not found.
    echo [*] Running 'npm install' in frontend...
    cd frontend
    call npm install
    cd ..
) else (
    echo [OK] Frontend dependencies are already installed.
)

echo.
echo ===================================================
echo [1/2] Starting Backend Server in a new window (Port 5000)...
start "Tani Backend" cmd /k "cd backend && npm start"

echo [2/2] Starting Frontend Dev Server in a new window (Port 5173)...
start "Tani Frontend" cmd /k "cd frontend && npm run dev"

echo.
echo ===================================================
echo  Both servers are launching in separate windows!
echo  - Backend API: http://localhost:5000/api
echo  - Frontend UI: http://localhost:5173
echo ===================================================
echo.
pause
