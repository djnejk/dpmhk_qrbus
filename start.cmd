@echo off
cd /d "%~dp0"
if not exist config.php (
    copy /Y config.php.example config.php >nul
    if errorlevel 1 exit /b 1
)
echo http://127.0.0.1:8766/
php -r "exit(@fsockopen('127.0.0.1',8766) ? 0 : 1);"
if not errorlevel 1 (
    echo Port 8766 is already in use. No second server started.
    exit /b 0
)
php -d enable_post_data_reading=0 -d display_errors=0 -S 127.0.0.1:8766 server.php
