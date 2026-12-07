@echo off
rem Starts the portal + admin. Uses the bundled Node in .\runtime if present, otherwise the system Node.
cd /d "%~dp0"
if exist runtime\node\node.exe (set NODE=runtime\node\node.exe) else (set NODE=node)
"%NODE%" server\server.mjs
pause
