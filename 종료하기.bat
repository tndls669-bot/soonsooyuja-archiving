@echo off
title 순수유자 아카이빙 시스템 종료기
echo ===================================================
echo   순수유자 아카이빙 시스템(포트 3000)을 종료합니다...
echo ===================================================
echo.

set FOUND=0
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :3000 ^| findstr LISTENING') do (
    taskkill /f /pid %%a >nul 2>&1
    echo [성공] 실행 중이던 아카이빙 서버(PID: %%a)를 종료했습니다.
    set FOUND=1
)

if %FOUND%==0 (
    echo [안내] 실행 중인 아카이빙 서버가 없습니다.
)

echo.
echo 3초 후에 이 창이 자동으로 닫힙니다.
timeout /t 3 > nul
