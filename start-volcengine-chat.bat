@echo off
REM 火山引擎配置完成后的启动指南

echo ============================================
echo   火山引擎使用指南
echo ============================================
echo.

REM 检查配置
echo [1/4] 检查火山引擎配置...
node check-volcengine.js

echo.
echo [2/4] 配置火山引擎 API Key...
echo.
echo 请选择配置方式:
echo.
echo 1. 如果还没有配置 API Key，运行:
echo    node setup-volcengine.js your-api-key
echo.
echo 2. 如果已经配置，按任意键继续...
pause >nul

echo.
echo [3/4] 关于 Gateway 启动问题...
echo.
echo    Gateway UI 启动遇到技术问题，但您仍然可以使用火山引擎！
echo.
echo    方案一: 使用命令行对话（推荐）
echo      pnpm openclaw chat --model volcengine-plan/ark-code-latest
echo.
echo    方案二: 等待 Gateway UI 修复
echo      我们会继续尝试解决 Gateway UI 的启动问题
echo.
echo [4/4] 开始使用火山引擎...
echo.
echo ============================================

REM 询问用户是否要启动命令行对话
echo.
set /p choice="是否启动命令行对话模式？(y/n): "
if /i "%choice%"=="y" (
    echo.
    echo 启动命令行对话模式...
    echo.
    cd /d "%~dp0"
    pnpm openclaw chat --model volcengine-plan/ark-code-latest
) else (
    echo.
    echo 您可以随时运行以下命令启动对话:
    echo.
    echo cd e:/AI改变世界/【openclaw】/openclaw-main
    echo pnpm openclaw chat --model volcengine-plan/ark-code-latest
    echo.
)

echo.
echo ============================================
echo   使用提示
echo ============================================
echo.
echo 1. 选择模型:
echo    - volcengine-plan/ark-code-latest (推荐)
echo    - volcengine-plan/doubao-seed-code
echo    - volcengine-plan/glm-4.7
echo.
echo 2. 退出对话:
echo    - 输入 /exit 或按 Ctrl+C
echo.
echo 3. 切换模型:
echo    - 使用 /model 命令切换
echo.
echo ============================================
pause
