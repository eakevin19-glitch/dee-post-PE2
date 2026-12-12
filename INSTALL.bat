@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (echo Please install Node.js 20 or newer from https://nodejs.org/ & pause & exit /b 1)
echo Installing workspace dependencies...
call npm install
if errorlevel 1 (echo Install failed. & pause & exit /b 1)
if not exist .env copy .env.example .env
echo.
echo Installation complete.
echo Edit .env and set ADMIN_PASSWORD, SESSION_SECRET and TOKEN_ENCRYPTION_KEY.
pause
