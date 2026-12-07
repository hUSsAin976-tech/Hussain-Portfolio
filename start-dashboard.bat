@echo off
title Hussain Portfolio CMS Dashboard
cd /d "%~dp0"
echo Starting Hussain Portfolio CMS Server on http://localhost:4000 ...
start "" http://localhost:4000/admin
node server/index.js
pause
