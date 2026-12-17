@echo off
chcp 65001 >nul
cd /d "%~dp0"
set "PATH=C:\Users\94285\AppData\Local\Programs\nodejs;%PATH%"

echo ==================================================
echo   铁馆转运军团 - 本地试玩服务启动中...
echo   1. 电脑浏览器打开下方 Local 地址
echo   2. 同一 Wi-Fi 下 iPhone Safari 打开 Network 地址
echo   3. 试玩期间请勿关闭此窗口
echo ==================================================
echo.

call npm run dev
pause
