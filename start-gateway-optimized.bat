@echo off
REM 火山引擎后端启动脚本（高内存优化版本）

echo ============================================
echo   OpenClaw Gateway 启动脚本 (高内存优化)
echo ============================================
echo.

REM 检查端口占用
echo [1/4] 检查端口 18789...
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

REM 设置优化的环境变量 - 使用编译后的版本，内存需求已大幅降低
echo [2/4] 配置 Node.js 环境变量...
set NODE_OPTIONS=--max-old-space-size=4096
set NODE_ENV=production

REM 启动后端
echo [3/4] 启动 Gateway 服务...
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
REM 使用编译后的版本（dist/entry.js），避免 tsx 实时编译的内存问题
node dist/entry.js gateway run

if %errorlevel% neq 0 (
    echo.
    echo ============================================
    echo   启动失败！
    echo ============================================
    echo.
    echo 错误代码: %errorlevel%
    echo.
    echo 可能的原因:
    echo   1. 内存不足 - 请:
    echo      - 关闭其他应用程序（浏览器、IDE等）
    echo      - 增加系统虚拟内存/页面文件大小
    echo      - 重启计算机释放内存
    echo   2. 依赖未安装 - 运行: pnpm install
    echo   3. 配置错误 - 检查 .env 和 openclaw.json
    echo.
    echo 建议:
    echo   如果持续出现内存问题，请确保系统有至少 16GB 可用内存
    echo.
    pause
    exit /b 1
)
