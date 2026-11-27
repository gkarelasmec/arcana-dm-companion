@echo off
setlocal
cd /d "%~dp0"
where npm >nul 2>nul || (echo Install Node.js LTS first. & pause & exit /b 1)
if not exist node_modules\electron\dist\electron.exe (
 call npm install --no-audit --no-fund
 if errorlevel 1 goto fail
)
call npm run dist:portable
if errorlevel 1 goto fail
explorer "%~dp0release"
pause
exit /b 0
:fail
echo Portable build failed. Copy the error.
pause
exit /b 1
