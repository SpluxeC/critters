@echo off
setlocal
where node.exe >nul 2>&1
if errorlevel 1 (
  echo Install Node.js 22 or newer, then reopen this launcher.
  pause
  exit /b 1
)
node "%~dp0tools\world-editor\launch.cjs" %*
set "RESULT=%ERRORLEVEL%"
if not "%RESULT%"=="0" pause
exit /b %RESULT%
