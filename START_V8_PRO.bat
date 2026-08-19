@echo off
cd /d "%~dp0"
set PORT=3810
start "MALIK VISUAL v8 PRO" cmd /k npm start
timeout /t 2 >nul
start http://localhost:3810
