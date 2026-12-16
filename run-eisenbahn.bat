@echo off
setlocal EnableExtensions
cd /d "%~dp0"
if not exist "node_modules\.bin\vite.cmd" (
  echo Bitte zuerst im Chronotop-Ordner npm ci starten.
  pause
  exit /b 1
)
if not exist "packages\client\public\demo\demo-data.json" (
  echo Die mitgelieferten Demodaten fehlen.
  pause
  exit /b 1
)
set "VITE_STATIC_DEMO=true"
set "VITE_BASE_PATH=/"
set "FALL=/#/learn/00000000-0000-0000-0000-000000000004?fall=eisenbahn"
echo Chronotop - Eine Eisenbahn, zwei Geschichten
echo http://127.0.0.1:4177%FALL%
echo Dieses Fenster beim Arbeiten offen lassen. Beenden mit Strg+C.
call npm run dev -w packages/client -- --host 127.0.0.1 --port 4177 --strictPort --open "%FALL%"
if errorlevel 1 (
  echo Start fehlgeschlagen. Bei bereits aktivem Chronotop die Adresse oben aufrufen.
  pause
  exit /b 1
)
