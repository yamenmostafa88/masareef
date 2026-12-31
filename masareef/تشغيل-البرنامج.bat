@echo off
setlocal
set "APP_DIR=%~dp0"
set "APP_FILE=%APP_DIR%index.html"

where msedge >nul 2>nul
if %errorlevel%==0 (
  start "" msedge --app="file:///%APP_FILE:\=/%"
  exit /b
)

where chrome >nul 2>nul
if %errorlevel%==0 (
  start "" chrome --app="file:///%APP_FILE:\=/%"
  exit /b
)

start "" "%APP_FILE%"
