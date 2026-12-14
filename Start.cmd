@echo off
setlocal
cd /d "%~dp0"
if exist "%LocalAppData%\Programs\Python\Python313\python.exe" (
 "%LocalAppData%\Programs\Python\Python313\python.exe" -B -u start.py %*
) else (
 where python.exe >nul 2>&1
 if errorlevel 1 goto offline
 python.exe -B -u start.py %*
)
if errorlevel 1 goto offline
exit /b 0
:offline
start "" "%~dp0Play.html"
