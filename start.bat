@echo off
setlocal
cd /d "%~dp0"
title TradeLink Full-Stack Platform
echo ===================================================
echo   Starting TradeLink B2B Procurement Platform...
echo ===================================================
echo Backend API : http://localhost:5000
echo Frontend UI : http://localhost:5173
echo.

where node >nul 2>&1
if not errorlevel 1 goto :check_deps
if exist "%ProgramFiles%\nodejs\node.exe" set "PATH=%ProgramFiles%\nodejs;%PATH%"
where node >nul 2>&1
if not errorlevel 1 goto :check_deps
if exist "%LocalAppData%\Programs\nodejs\node.exe" set "PATH=%LocalAppData%\Programs\nodejs;%PATH%"
where node >nul 2>&1
if not errorlevel 1 goto :check_deps

echo [ERROR] Node.js was not found on this PC.
echo Please install Node.js LTS from https://nodejs.org/ and re-run start.bat.
pause
exit /b 1

:check_deps
if exist "node_modules" goto :check_running
echo Installing dependencies...
call npm.cmd install
if errorlevel 1 (
    echo [ERROR] Failed to install dependencies.
    pause
    exit /b 1
)

:check_running
powershell -NoProfile -Command "try { $r = Invoke-WebRequest -Uri 'http://localhost:5173' -UseBasicParsing -TimeoutSec 2; if ($r.StatusCode -eq 200) { exit 0 } else { exit 1 } } catch { exit 1 }" >nul 2>&1
if not errorlevel 1 (
    echo TradeLink is already running on http://localhost:5173
    start "" "http://localhost:5173"
    pause
    exit /b 0
)

echo Launching server and client...
echo Browser will open automatically once http://localhost:5173 is ready.
echo.

start "" /b powershell -NoProfile -WindowStyle Hidden -Command "for ($i = 0; $i -lt 60; $i++) { try { $r = Invoke-WebRequest -Uri 'http://localhost:5173' -UseBasicParsing -TimeoutSec 1; if ($r.StatusCode -eq 200) { Start-Process 'http://localhost:5173'; break } } catch {}; Start-Sleep -Milliseconds 500 }"
call npm.cmd run dev
if errorlevel 1 (
    echo.
    echo [ERROR] TradeLink server stopped unexpectedly. Check the messages above.
)
pause
