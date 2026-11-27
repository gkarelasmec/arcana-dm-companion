@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js LTS 22.12+ or 24 first. & pause & exit /b 1)
where npm >nul 2>nul || (echo npm not found. & pause & exit /b 1)
if not exist node_modules\electron\dist\electron.exe (
  call npm install --no-audit --no-fund
  if errorlevel 1 goto fail
)
call npm run desktop
if errorlevel 1 goto fail
exit /b 0
:fail
echo ARCANA startup failed. Keep this window and copy the error. Your old HTML and backups remain separate.
pause
exit /b 1
