@echo off
cd /d "%~dp0"
start "" /b powershell -NoProfile -Command "Start-Sleep -Seconds 1; Start-Process 'http://localhost:18763/'"
where node >nul 2>nul
if %errorlevel%==0 (
  node server.cjs
) else (
  powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0serve.ps1" -NoBrowser
)
