@echo off
REM 火山引擎配置脚本 - 不需要启动 Gateway

echo ============================================
echo   火山引擎快速配置工具
echo ============================================
echo.

if "%1"=="" (
    echo 用法: config-volcengine.bat your-api-key
    echo.
    echo 示例: config-volcengine.bat abc123def456...
    echo.
    pause
    exit /b 1
)

set API_KEY=%1

echo [1/3] 配置 .env 文件...
echo.

REM 备份 .env 文件
if exist .env (
    copy .env .env.backup >nul
    echo    已创建备份: .env.backup
)

REM 检查并更新 API Key
findstr /C:"VOLCANO_ENGINE_API_KEY" .env >nul
if %errorlevel%==0 (
    echo    更新现有 VOLCANO_ENGINE_API_KEY
    powershell -Command "(Get-Content .env) -replace 'VOLCANO_ENGINE_API_KEY=.*', 'VOLCANO_ENGINE_API_KEY=%API_KEY%' | Set-Content .env"
) else (
    echo    添加新的 VOLCANO_ENGINE_API_KEY
    echo VOLCANO_ENGINE_API_KEY=%API_KEY%>> .env
)

echo.
echo [2/3] 配置完成！
echo.
echo    API Key: %API_KEY:~0,10%...%API_KEY:~-4%
echo    文件: .env
echo.
echo [3/3] 下一步:
echo.
echo    要使用火山引擎，您需要启动后端服务。
echo.
echo    快速启动:
echo      1. 关闭其他应用程序释放内存
echo      2. 双击运行: start-gateway-optimized.bat
echo.
echo    或手动启动:
echo      cd e:/AI改变世界/【openclaw】\openclaw-main
echo      set NODE_OPTIONS=--max-old-space-size=8192
echo      npx tsx src/entry.ts gateway run
echo.
echo ============================================
echo   配置完成！
echo ============================================
echo.
echo 按任意键关闭此窗口...
pause >nul
