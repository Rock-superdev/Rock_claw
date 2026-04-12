@echo off
REM OpenClaw Gateway 快速启动脚本
REM 使用预编译版本，内存需求低，启动快

echo ============================================
echo   OpenClaw Gateway 快速启动
echo ============================================
echo.

REM 检查端口占用
echo [1/3] 检查端口 18789...
netstat -ano | findstr :18789 | findstr LISTENING >nul
if %errorlevel% == 0 (
    echo    警告: 端口 18789 已被占用
    echo    正在尝试停止现有进程...
    for /f "tokens=5" %%a in ('netstat -ano ^| findstr :18789 ^| findstr LISTENING') do (
        echo    停止进程 %%a
        taskkill /F /PID %%a >nul 2>&1
    )
    timeout /t 2 /nobreak >nul
)

REM 设置环境变量（使用编译后的版本，内存需求低）
echo [2/3] 配置环境...
set NODE_OPTIONS=--max-old-space-size=4096
set NODE_ENV=production
REM API Key 应该从 ~/.openclaw/.env 或系统环境变量中读取
REM 不要在这里硬编码 API Key，否则推送到 GitHub 会泄露！

REM 启动 Gateway
echo [3/3] 启动 Gateway（使用编译版本）...
echo.
echo ============================================
echo   Gateway 启动中...
echo   地址: ws://127.0.0.1:18789
echo   健康检查: http://127.0.0.1:18789/health
echo ============================================
echo.
echo 提示: 按 Ctrl+C 停止服务
echo.

cd /d "%~dp0"
node dist/entry.js gateway run

if %errorlevel% neq 0 (
    echo.
    echo ============================================
    echo   启动失败
    echo ============================================
    echo.
    echo 可能的原因:
    echo   1. dist 目录不存在 - 需要先运行构建
    echo   2. 依赖未安装 - 运行: pnpm install
    echo   3. 配置错误 - 检查 .env 和 openclaw.json
    echo.
    pause
    exit /b 1
)
