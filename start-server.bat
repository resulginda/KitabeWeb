@echo off
echo Starting KitabeApp Web Server...
echo.
echo Server will be available at: http://localhost:8000
echo.
echo Press Ctrl+C to stop the server
echo.

REM Try Python 3 first
python -m http.server 8000 2>nul
if %errorlevel% neq 0 (
    REM Try Python 2
    python -m SimpleHTTPServer 8000 2>nul
    if %errorlevel% neq 0 (
        REM Try Node.js http-server
        echo Python not found. Trying Node.js...
        npx http-server -p 8000 -c-1
        if %errorlevel% neq 0 (
            echo.
            echo ERROR: Could not start server.
            echo Please install Python or Node.js
            echo.
            pause
        )
    )
)

