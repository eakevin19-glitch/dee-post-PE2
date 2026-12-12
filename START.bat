@echo off
cd /d "%~dp0"
if not exist node_modules (echo Run INSTALL.bat first. & pause & exit /b 1)
if not exist .env (copy .env.example .env & echo Edit .env then run again. & pause & exit /b 1)
start "" http://localhost:5000
npm start
pause
