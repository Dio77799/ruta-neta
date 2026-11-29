@echo off
chcp 65001 >nul
title Ruta Neta (servidor local)
cd /d "%~dp0"
set PUERTO=8080
set PY=
where py >nul 2>nul && set PY=py -3
if not defined PY where python >nul 2>nul && set PY=python
if not defined PY goto sinpython
echo.
echo   Ruta Neta esta corriendo en http://localhost:%PUERTO%
echo   Deja esta ventana abierta mientras la usas. Para apagarla, cierrala.
echo.
start "" cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:%PUERTO%/index.html"
%PY% -m http.server %PUERTO% --bind 127.0.0.1
goto :eof

:sinpython
echo.
echo   No encontre Python. Abro index.html directo: funciona todo menos el modo
echo   sin conexion y las notificaciones del sistema. Para eso instala Python
echo   o publica la app (ver GUIA_PUBLICACION.md).
echo.
start "" "%~dp0index.html"
pause
