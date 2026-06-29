@echo off
setlocal
cd /d "%~dp0"
node convert.js %*
pause
