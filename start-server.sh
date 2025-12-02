#!/bin/bash

echo "Starting KitabeApp Web Server..."
echo ""
echo "Server will be available at: http://localhost:8000"
echo ""
echo "Press Ctrl+C to stop the server"
echo ""

# Try Python 3 first
if command -v python3 &> /dev/null; then
    python3 -m http.server 8000
elif command -v python &> /dev/null; then
    python -m SimpleHTTPServer 8000
elif command -v npx &> /dev/null; then
    echo "Python not found. Using Node.js..."
    npx http-server -p 8000 -c-1
else
    echo "ERROR: Could not start server."
    echo "Please install Python or Node.js"
    exit 1
fi

