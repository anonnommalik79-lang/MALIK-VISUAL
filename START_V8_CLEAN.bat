@echo off
cd /d "%~dp0"
set PORT=3808
start "" http://localhost:3808
npm start
pause
