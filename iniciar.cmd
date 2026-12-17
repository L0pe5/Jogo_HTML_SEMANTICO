@echo off
cd /d "%~dp0"
echo Tag Quest - abra http://127.0.0.1:3210 no navegador.
echo Mantenha esta janela aberta durante o jogo.
node server.js
if errorlevel 1 pause
