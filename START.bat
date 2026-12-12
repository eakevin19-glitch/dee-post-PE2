@echo off
cd /d "%~dp0"
if not exist node_modules (echo Run INSTALL.bat first. & pause & exit /b 1)
if not exist .env (copy .env.example .env & echo Edit .env first, then run START.bat again. & pause & exit /b 1)
call npm run dev
pause
