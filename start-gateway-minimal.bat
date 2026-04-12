@echo off
REM 最小化启动 - 只启动核心功能

echo ============================================
echo   最小化启动 OpenClaw Gateway
echo ============================================
echo.

REM 检查配置
echo [1/3] 检查配置文件...
if not exist .env (
    echo    错误: .env 文件不存在
    echo    请先创建 .env 文件
    pause
    exit /b 1
)
echo    配置文件存在

REM 检查 API Key
echo [2/3] 检查 API Key...
findstr /C:"VOLCANO_ENGINE_API_KEY=" .env >nul
if %errorlevel%==0 (
    findstr /C:"VOLCANO_ENGINE_API_KEY=your-volcengine" .env >nul
    if %errorlevel%==0 (
        echo    警告: API Key 未配置
        echo    请运行: node setup-volcengine.js your-api-key
    ) else (
        echo    API Key 已配置
    )
) else (
    echo    警告: API Key 未配置
    echo    请运行: node setup-volcengine.js your-api-key
)

REM 启动服务
echo [3/3] 启动 Gateway...
echo.
echo ============================================
echo.
echo 提示:
echo   - 如果启动时间超过 2 分钟，请按 Ctrl+C 停止
echo   - 然后重启计算机后再试
echo.
echo ============================================

cd /d "%~dp0"
REM 使用编译后的版本（dist/entry.js），避免 tsx 实时编译的内存问题
set NODE_OPTIONS=--max-old-space-size=4096
node dist/entry.js gateway run

if %errorlevel% neq 0 (
    echo.
    echo ============================================
    echo   启动失败
    echo ============================================
    echo.
    echo 建议:
    echo   1. 重启计算机
    echo   2. 关闭所有其他应用
    echo   3. 检查系统内存是否充足
    echo.
    pause
)
