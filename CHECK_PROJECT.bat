@echo off
setlocal
cd /d "%~dp0"
echo MALIK VISUAL v7 - project checks
echo.
node --check server.mjs || goto :fail
node --check server\provider-router.mjs || goto :fail
node --check public\app.js || goto :fail
node --check public\v7.js || goto :fail
node tests\smoke-test.mjs || goto :fail
node tests\v7-auth-test.mjs || goto :fail
echo.
echo ALL V7 CHECKS PASSED
pause
exit /b 0
:fail
echo.
echo CHECK FAILED
pause
exit /b 1
