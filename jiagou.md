# OpenClaw 项目架构文档

## 项目概述

**OpenClaw** 是一个个人 AI 助手项目，运行在用户自己的设备上，支持多通道消息集成。

- **版本**: 2026.4.10
- **技术栈**: TypeScript + Node.js
- **包管理器**: pnpm@10.32.1
- **Node.js 要求**: >= 22.14.0 (推荐 v24)

---

## 1. 项目整体架构

### 1.1 架构分层

```
┌─────────────────────────────────────────────────────────────┐
│                     客户端层 (Clients)                      │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────┐  │
│  │   Web    │ │   iOS    │ │  Android │ │   macOS     │  │
│  │   UI     │ │   App    │ │   App    │ │   App       │  │
│  └──────────┘ └──────────┘ └──────────┘ └──────────────┘  │
└─────────────────────────────────────────────────────────────┘
                            ↓ WebSocket
┌─────────────────────────────────────────────────────────────┐
│                   Gateway (网关层)                          │
│  ┌─────────────────────────────────────────────────────┐   │
│  │          Express HTTP Server + Hono                 │   │
│  │    端口: 18789 (默认) / 19001 (dev profile)        │   │
│  └─────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                   Agent Runtime (代理运行时)                │
│  ┌─────────────────────────────────────────────────────┐   │
│  │              Pi Agent (@mariozechner/pi)            │   │
│  │         RPC 模式 + 工具流 + 块流                    │   │
│  └─────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│              通道层 (Channels / Extensions)                  │
│  ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐  │
│  │WhatsApp│Telegram│Discord│ Slack │Signal │ iMessage│ │
│  └──────┘ └──────┘ └──────┘ └──────┘ └──────┘ └──────┘  │
│  ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐  │
│  │ Matrix │ LINE │Teams  │ GChat │ IRC   │ Webhook│  │
│  └──────┘ └──────┘ └──────┘ └──────┘ └──────┘ └──────┘  │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│              模型提供商层 (Model Providers)                  │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────┐  │
│  │  OpenAI  │ │Anthropic │ │  Google  │ │  其他提供商  │  │
│  │ChatGPT/  │ │  Claude  │ │  Gemini  │ │VolcEngine等  │  │
│  │  Codex   │ │          │ │          │ │              │  │
│  └──────────┘ └──────────┘ └──────────┘ └──────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

---

## 2. 核心目录结构

### 2.1 后端源码 (`src/`)

```
src/
├── acp/                    # Agent Control Protocol (代理控制协议)
│   ├── control-plane/      # 控制平面管理器
│   ├── runtime/           # ACP 运行时
│   └── session.ts         # 会话管理
│
├── agents/                # 代理核心逻辑
│   ├── auth-profiles/     # 认证配置文件管理
│   ├── model-catalog/     # 模型目录
│   └── acp-spawn.ts       # ACP 代理生成
│
├── gateway/               # Gateway 服务器
│   ├── server.ts          # Express/Hono 服务器
│   ├── protocol/          # WebSocket 协议
│   └── android-node/      # Android 节点集成
│
├── channels/              # 消息通道 (扩展)
│   ├── plugins/           # 各通道插件实现
│   │   ├── telegram/      # Telegram 机器人
│   │   ├── discord/       # Discord 机器人
│   │   ├── slack/         # Slack 集成
│   │   ├── whatsapp/      # WhatsApp (Business API)
│   │   ├── signal/        # Signal
│   │   ├── imessage/      # iMessage (BlueBubbles)
│   │   ├── matrix/        # Matrix 协议
│   │   ├── line/          # LINE
│   │   └── ...            # 其他通道
│   └── runtime/           # 通道运行时
│
├── plugins/               # 插件系统
│   ├── provider-discovery/ # 提供商发现
│   ├── provider-runtime/   # 提供商运行时
│   └── public-surface-runtime/ # 公共表面运行时
│
├── extensions/            # 扩展插件
│   ├── providers/         # AI 模型提供商扩展
│   │   ├── openai/        # OpenAI/Claude
│   │   ├── anthropic/     # Anthropic Claude
│   │   ├── google/        # Google Gemini
│   │   └── ...
│   ├── channels/          # 通道扩展
│   ├── memory/            # 内存/记忆扩展
│   └── tools/             # 工具扩展
│
├── cli/                   # 命令行界面
│   ├── commands/          # CLI 命令实现
│   └── program.ts         # 命令程序定义
│
├── config/                # 配置管理
│   ├── base.ts            # 基础配置
│   └── loader.ts          # 配置加载器
│
├── sessions/              # 会话管理
│   ├── store.ts           # 会话存储
│   └── manager.ts         # 会话管理器
│
├── tools/                 # 内置工具
│   ├── browser/           # 浏览器自动化
│   ├── canvas/            # Canvas 工作区
│   ├── cron/              # 定时任务
│   └── web-search/        # 网络搜索
│
├── media/                 # 媒体处理
│   ├── understanding/     # 媒体理解 (图片/音频/视频)
│   ├── generation/        # 媒体生成
│   └── pipeline.ts        # 媒体管道
│
├── mcp/                   # Model Context Protocol
│   ├── plugin-tools-serve/ # MCP 工具服务
│   └── runtime/           # MCP 运行时
│
├── routing/               # 消息路由
│   ├── agent-router.ts    # 代理路由器
│   └── channel-router.ts  # 通道路由器
│
├── daemon/                # 守护进程
│   ├── launchd.ts         # macOS launchd
│   ├── systemd.ts         # Linux systemd
│   └── windows-service.ts # Windows 服务
│
├── security/              # 安全策略
│   ├── ssrf-policy.ts     # SSRF 防护
│   └── auth.ts            # 认证
│
├── i18n/                  # 国际化
├── logging/               # 日志系统
├── tui/                   # 终端 UI
├── wizard/                # 配置向导
└── index.ts               # 入口文件
```

### 2.2 前端 UI (`ui/`)

```
ui/
├── src/
│   ├── ui/                # Lit 组件
│   ├── i18n/              # 国际化资源
│   ├── styles/            # 样式文件
│   ├── local-storage.ts   # 本地存储管理
│   └── main.ts            # 入口文件
├── public/                # 静态资源
├── index.html             # HTML 模板
├── vite.config.ts         # Vite 配置
└── package.json           # UI 依赖
```

### 2.3 其他重要目录

```
openclaw-main/
├── apps/                  # 原生应用
│   ├── ios/               # iOS 应用 (Swift)
│   ├── android/           # Android 应用 (Kotlin)
│   └── macos/             # macOS 应用 (Swift)
│
├── packages/              # 共享包
│   ├── plugin-sdk/        # 插件 SDK
│   ├── memory-host-sdk/   # 内存主机 SDK
│   └── ...
│
├── extensions/            # 扩展插件
│   ├── providers/         # AI 提供商
│   ├── channels/          # 消息通道
│   └── ...
│
├── scripts/               # 构建和工具脚本
│   ├── build-all.mjs      # 构建脚本
│   ├── run-node.mjs       # Node 运行器
│   └── ...
│
├── docs/                  # 文档
├── test/                  # 测试文件
├── dist/                  # 构建输出 (生成后)
├── .env                   # 环境变量配置
├── openclaw.mjs           # CLI 入口
└── package.json           # 项目配置
```

---

## 3. 核心技术组件

### 3.1 Gateway (网关)

**文件位置**: `src/gateway/`

- **服务器**: Express + Hono
- **协议**: WebSocket (自定义协议)
- **端口**: 18789 (默认) / 19001 (开发模式)
- **功能**:
  - 会话管理
  - 配置热重载
  - 事件流分发
  - WebSocket 连接管理

### 3.2 Agent Runtime (代理运行时)

**依赖**: `@mariozechner/pi-agent-core`

- **模式**: RPC (Remote Procedure Call)
- **特性**:
  - 工具流 (Tool Streaming)
  - 块流 (Block Streaming)
  - 会话隔离
  - 多代理路由

### 3.3 Channel Plugins (通道插件)

**位置**: `src/channels/plugins/` 和 `extensions/channels/`

支持的通道:
- 即时通讯: WhatsApp, Telegram, Discord, Slack, Signal, iMessage
- 企业通讯: Google Chat, Microsoft Teams, Mattermost
- 开源协议: Matrix, IRC, LINE, Feishu
- 其他: Webhook, Twitch, Zalo, WeChat

### 3.4 Provider Plugins (提供商插件)

**位置**: `extensions/providers/`

支持的 AI 提供商:
- OpenAI (GPT-4, GPT-3.5)
- Anthropic (Claude)
- Google (Gemini)
- VolcEngine (火山引擎)
- OpenRouter
- 其他兼容提供商

### 3.5 Tools (工具系统)

**位置**: `src/tools/` 和 `extensions/tools/`

内置工具:
- **Browser**: Playwright 浏览器自动化
- **Canvas**: A2UI (Agent-to-UI) 可视化工作区
- **Cron**: 定时任务调度
- **Web Search**: 网络搜索 (Brave/Perplexity)
- **Media**: 图片/音频/视频处理
- **Memory**: 记忆存储和检索

---

## 4. 数据流

### 4.1 消息处理流程

```
用户消息 (WhatsApp/Telegram/等)
    ↓
Channel Plugin (接收消息)
    ↓
Gateway (路由分发)
    ↓
Session Manager (会话识别)
    ↓
Agent Runtime (Pi Agent)
    ↓
Provider Plugin (调用 AI 模型)
    ↓
Agent Runtime (处理响应)
    ↓
Gateway (分发回复)
    ↓
Channel Plugin (发送回复)
    ↓
用户接收回复
```

### 4.2 配置加载流程

```
启动
    ↓
加载 openclaw.json
    ↓
加载 .env 环境变量
    ↓
合并配置 (~/.openclaw/openclaw.json)
    ↓
验证配置完整性
    ↓
初始化组件
```

---

## 5. 开发环境配置与启动命令

### 5.1 系统环境要求

#### 当前开发环境

```yaml
操作系统: Windows 10 Pro 10.0.19045
Node.js: v24.13.0
包管理器: pnpm@10.32.1
项目路径: E:\AI改变世界\【openclaw】\openclaw-main
```

#### 环境要求

| 组件 | 最低要求 | 推荐版本 |
|------|----------|----------|
| Node.js | >= 22.14.0 | v24.x |
| pnpm | 10.x | 10.32.1 |
| 内存 | 8 GB | 16 GB+ |
| 磁盘空间 | 2 GB | 5 GB+ |

### 5.2 环境安装步骤

#### 步骤 1: 安装 Node.js

```bash
# 下载并安装 Node.js v24
# 访问: https://nodejs.org/

# 验证安装
node --version
# 应输出: v24.13.0 或更高版本
```

#### 步骤 2: 安装 pnpm

```bash
# 使用 npm 全局安装 pnpm
npm install -g pnpm@10.32.1

# 验证安装
pnpm --version
# 应输出: 10.32.1
```

#### 步骤 3: 安装项目依赖

```bash
# 进入项目目录
cd E:\AI改变世界\【openclaw】\openclaw-main

# 安装所有依赖 (包括工作区的所有 105 个项目)
pnpm install

# 安装过程会:
# - 下载 1229 个包
# - 编译原生模块 (@discordjs/opus, sharp, esbuild 等)
# - 运行 postinstall 脚本
# - 预计时间: 10-20 分钟 (取决于网络速度)
```

#### 步骤 4: 创建环境配置文件

```bash
# 复制示例配置文件
cp .env.example .env

# 编辑 .env 文件，添加必要的配置
# 最少需要配置:
# OPENCLAW_GATEWAY_TOKEN=your-random-token-here

# 可选配置 (AI 模型):
# OPENAI_API_KEY=sk-your-openai-key
# ANTHROPIC_API_KEY=sk-ant-your-anthropic-key
# GEMINI_API_KEY=your-google-gemini-key
```

### 5.3 后端服务启动

#### ⭐ 方式 0: 使用预编译版本 (强烈推荐，内存需求低)

**最佳实践**：使用项目提供的预编译文件，避免 tsx 实时编译的内存开销。

**Windows (CMD):**
```cmd
# 设置 Node.js 内存限制（降低到 4GB）
set NODE_OPTIONS=--max-old-space-size=4096

# 启动后端 Gateway（使用编译后的版本）
node dist/entry.js gateway run
```

**或使用批处理脚本:**
```cmd
# 双击运行以下任一脚本
start-gateway.bat           # 标准启动
start-gateway-quick.bat     # 快速启动（推荐）
start-gateway-optimized.bat # 优化启动
```

**优势**:
- ✅ 内存需求从 8GB+ 降低到 4GB
- ✅ 启动速度快（约 20-30 秒）
- ✅ 稳定性高，不会出现 tsx 编译内存问题

---

#### 方式 1: 开发模式 (不推荐，内存需求高)

由于项目规模较大，完整构建需要大量内存（约 4GB+），开发时可直接运行 TypeScript 源代码：

**Windows (CMD):**
```cmd
# 设置 Node.js 内存限制
set NODE_OPTIONS=--max-old-space-size=8192

# 启动后端 Gateway
pnpm exec node --import tsx src/index.ts gateway --allow-unconfigured --port 18789
```

**Windows (PowerShell):**
```powershell
# 设置环境变量
$env:NODE_OPTIONS="--max-old-space-size=8192"

# 启动后端
pnpm exec node --import tsx src/index.ts gateway --allow-unconfigured --port 18789
```

**Git Bash / Linux / macOS:**
```bash
# 设置环境变量并启动
export NODE_OPTIONS=--max-old-space-size=8192
pnpm exec node --import tsx src/index.ts gateway --allow-unconfigured --port 18789
```

#### 方式 2: 生产构建模式 (仅在需要重新编译时使用)

**注意**：项目已提供预编译版本，通常不需要重新构建。

```bash
# 1. 构建项目 (需要 4GB+ 内存，耗时较长)
pnpm build

# 2. 启动后端
pnpm start
# 或
node dist/index.js gateway
```

#### 后端启动参数说明

| 参数 | 说明 | 默认值 |
|------|------|--------|
| `--port` | Gateway 监听端口 | 18789 |
| `--allow-unconfigured` | 允许未配置启动 | - |
| `--dev` | 开发模式 (使用 ~/.openclaw-dev) | - |
| `--profile` | 使用指定配置文件 | - |

#### 后端服务验证

```bash
# 检查服务是否启动
curl http://127.0.0.1:18789/

# 应返回类似以下内容:
# Control UI assets not found. Build them with `pnpm ui:build`...

# 查看进程
netstat -ano | grep 18789
# 或
wmic process where "CommandLine like '%tsx%gateway%'" get ProcessId,CommandLine
```

### 5.4 前端 UI 启动

#### 步骤 1: 安装 UI 依赖

```bash
# UI 依赖已在主项目 pnpm install 时安装
# 如果需要单独安装:
pnpm --filter openclaw-control-ui install
```

#### 步骤 2: 启动前端开发服务器

```bash
# 使用 pnpm filter 启动 UI
pnpm --filter openclaw-control-ui dev

# 或直接在 ui 目录下启动
cd ui
pnpm dev
```

#### 前端启动配置

前端使用 Vite 开发服务器，配置位于 `ui/vite.config.ts`:

```typescript
{
  server: {
    host: true,        // 监听所有网络接口
    port: 5173,        // 默认端口
    strictPort: true   // 端口被占用时失败而非自动尝试下一个端口
  }
}
```

#### 前端服务验证

```bash
# 检查服务是否启动
curl http://localhost:5173/

# 应返回 HTML 页面，标题为 "OpenClaw Control"

# 查看进程
netstat -ano | grep 5173
# 或在浏览器访问: http://localhost:5173/
```

### 5.5 完整启动流程

#### 一键启动脚本

创建 `start-dev.bat` (Windows) 或 `start-dev.sh` (Linux/macOS):

**start-dev.bat:**
```batch
@echo off
echo Starting OpenClaw Development Environment...

echo.
echo [1/2] Starting Backend Gateway...
start "OpenClaw Gateway" cmd /k "set NODE_OPTIONS=--max-old-space-size=8192 && pnpm exec node --import tsx src/index.ts gateway --allow-unconfigured --port 18789"

timeout /t 5 /nobreak > nul

echo.
echo [2/2] Starting Frontend UI...
start "OpenClaw UI" cmd /k "pnpm --filter openclaw-control-ui dev"

echo.
echo Services starting...
echo Backend: http://127.0.0.1:18789
echo Frontend: http://localhost:5173/
echo.
echo Press any key to exit...
pause > nul
```

**start-dev.sh:**
```bash
#!/bin/bash
echo "Starting OpenClaw Development Environment..."

echo ""
echo "[1/2] Starting Backend Gateway..."
export NODE_OPTIONS=--max-old-space-size=8192
pnpm exec node --import tsx src/index.ts gateway --allow-unconfigured --port 18789 &
BACKEND_PID=$!
echo "Backend started with PID: $BACKEND_PID"

sleep 5

echo ""
echo "[2/2] Starting Frontend UI..."
pnpm --filter openclaw-control-ui dev &
FRONTEND_PID=$!
echo "Frontend started with PID: $FRONTEND_PID"

echo ""
echo "Services started successfully!"
echo "Backend: http://127.0.0.1:18789 (PID: $BACKEND_PID)"
echo "Frontend: http://localhost:5173/ (PID: $FRONTEND_PID)"
echo ""
echo "Press Ctrl+C to stop all services..."

# 等待信号
trap "kill $BACKEND_PID $FRONTEND_PID; exit" INT TERM
wait
```

### 5.6 停止服务

#### 停止后端

```bash
# 查找后端进程
netstat -ano | grep 18789

# 停止进程 (将 <PID> 替换为实际进程 ID)
taskkill /F /PID <PID>

# 或使用 wmic
wmic process where "CommandLine like '%tsx%src/index.ts%gateway%'" delete
```

#### 停止前端

```bash
# 查找前端进程
netstat -ano | grep 5173

# 停止进程
taskkill /F /PID <PID>

# 或在运行前端的终端按 Ctrl+C
```

### 5.7 当前运行服务状态

```yaml
后端 Gateway:
  状态: ✅ 运行中
  PID: 18936
  端口: 18789
  地址: http://127.0.0.1:18789
  启动命令: node --import tsx src/index.ts gateway --allow-unconfigured
  内存限制: 8192 MB

前端 Control UI:
  状态: ✅ 运行中
  PID: 12128
  端口: 5173
  地址: http://localhost:5173/
  框架: Vite + Lit
  开发服务器: Vite v8.0.8
```

### 5.8 故障排查

#### 问题 1: 内存不足错误

```
FATAL ERROR: NewSpace::EnsureCurrentCapacity Allocation failed - JavaScript heap out of memory
```

**解决方案**: 增加 Node.js 内存限制
```bash
set NODE_OPTIONS=--max-old-space-size=8192
# 或更大的值
set NODE_OPTIONS=--max-old-space-size=16384
```

#### 问题 2: 端口已被占用

```
Port 18789 is already in use
```

**解决方案**: 停止占用端口的进程
```bash
# 查找占用端口的进程
netstat -ano | grep 18789

# 停止进程
taskkill /F /PID <PID>
```

#### 问题 3: pnpm 命令未找到

```
pnpm: command not found
```

**解决方案**: 安装 pnpm
```bash
npm install -g pnpm@10.32.1
```

#### 问题 4: TypeScript 编译错误

```
Cannot find module 'xxx'
```

**解决方案**: 重新安装依赖
```bash
rm -rf node_modules
pnpm install
```

### 5.9 开发工作流

#### 典型开发流程

```bash
# 1. 拉取最新代码
git pull origin main

# 2. 更新依赖
pnpm install

# 3. 启动后端 (终端 1)
set NODE_OPTIONS=--max-old-space-size=8192
pnpm exec node --import tsx src/index.ts gateway --allow-unconfigured

# 4. 启动前端 (终端 2)
pnpm --filter openclaw-control-ui dev

# 5. 开发调试
# - 后端: http://127.0.0.1:18789
# - 前端: http://localhost:5173/

# 6. 运行测试
pnpm test

# 7. 代码检查
pnpm lint
pnpm format:check
```

#### 热重载

- **后端**: 使用 `--watch` 模式可自动重启 (需要完整构建)
- **前端**: Vite 支持热模块替换 (HMR)，修改代码后自动刷新

---

## 6. 生产构建与部署

### 6.1 生产环境构建

```bash
# 完整构建 (需要 4GB+ 内存)
pnpm build

# 构建输出
# - dist/ 目录包含编译后的 JavaScript
# - dist/control-ui/ 包含前端 UI 构建产物
```

### 6.2 生产环境启动

```bash
# 使用构建后的代码启动
pnpm start
# 或
node dist/index.js gateway
```

### 6.3 Docker 部署

```bash
# 构建镜像
docker build -t openclaw:latest .

# 运行容器
docker run -d \
  -p 18789:18789 \
  -v ~/.openclaw:/root/.openclaw \
  --env-file .env \
  openclaw:latest
```

---

## 7. 环境配置

### 7.1 必需配置

```bash
# .env 文件
OPENCLAW_GATEWAY_TOKEN=your-random-token
```

### 7.2 AI 模型配置 (至少配置一个)

```bash
# OpenAI (推荐用于聊天)
OPENAI_API_KEY=sk-...

# Anthropic Claude
ANTHROPIC_API_KEY=sk-ant-...

# Google Gemini
GEMINI_API_KEY=...

# VolcEngine 火山引擎 (Coding Plan - 代码生成)
VOLCANO_ENGINE_API_KEY=your-volcengine-api-key-here
```

#### 火山引擎 Coding Plan 配置

火山引擎提供了专用的 Coding Plan 模型，适用于代码生成和编程任务。

**提供商信息**:
- **提供商 ID**: `volcengine-plan`
- **Base URL**: `https://ark.cn-beijing.volces.com/api/coding/v3`
- **环境变量**: `VOLCANO_ENGINE_API_KEY`

**可用模型**:
| 模型 ID | 模型名称 | 说明 |
|---------|----------|------|
| `ark-code-latest` | Ark Coding Plan | 默认推荐，通用代码生成 |
| `doubao-seed-code` | Doubao Seed Code | 豆包代码模型 |
| `glm-4.7` | GLM 4.7 Coding | 智谱代码模型 |
| `kimi-k2-thinking` | Kimi K2 Thinking | Kimi 思维链模型 |
| `kimi-k2.5` | Kimi K2.5 Coding | Kimi K2.5 代码模型 |

**完整模型引用格式**: `volcengine-plan/<model-id>`

例如:
- `volcengine-plan/ark-code-latest` (默认)
- `volcengine-plan/doubao-seed-code`
- `volcengine-plan/glm-4.7`

**配置步骤**:

1. 在 `.env` 文件中添加 API Key:
   ```bash
   VOLCANO_ENGINE_API_KEY=your-actual-volcengine-api-key
   ```

2. 重启后端服务使配置生效

3. (可选) 在配置文件中设置默认模型:
   ```json
   {
     "gateway": {
       "mode": "local",
       "auth": {
         "mode": "token",
         "token": "your-token"
       }
     }
   }
   ```
   
   注意: 模型选择可以在控制面板中动态切换，无需在配置文件中固定。

**使用场景**:
- 代码生成和补全
- 代码审查和优化建议
- 技术问题解答
- 编程教学和解释

### 7.3 通道配置 (可选)

```bash
# Telegram
TELEGRAM_BOT_TOKEN=...

# Discord
DISCORD_BOT_TOKEN=...

# Slack
SLACK_BOT_TOKEN=xoxb-...
SLACK_APP_TOKEN=xapp-...
```

---

## 8. 服务端口

| 服务 | 端口 | 说明 |
|------|------|------|
| Gateway | 18789 | 默认网关端口 |
| Gateway (dev) | 19001 | 开发模式端口 |
| Control UI | 5173 | 前端开发服务器 |
| Browser CDP | 自动分配 | Chrome DevTools Protocol |

---

## 8. 依赖关系

### 核心依赖

- **@mariozechner/pi-agent-core**: 代理运行时
- **@mariozechner/pi-tui**: 终端 UI
- **@slack/bolt**: Slack 集成
- **grammy**: Telegram 机器人
- **discord.js**: Discord 集成
- **matrix-js-sdk**: Matrix 协议
- **playwright-core**: 浏览器自动化
- **express**: HTTP 服务器
- **hono**: 轻量级 Web 框架
- **ws**: WebSocket 实现

### 开发依赖

- **tsx**: TypeScript 执行器
- **tsdown**: TypeScript 打包工具
- **vitest**: 测试框架
- **vite**: 前端构建工具

---

## 9. 启动状态与验证

### 9.1 当前运行服务

✅ **后端 Gateway**
- PID: 18936
- 地址: http://127.0.0.1:18789
- 命令: `node --import tsx src/index.ts gateway --allow-unconfigured`
- 内存限制: 8192 MB

✅ **前端 Control UI**
- PID: 12128
- 地址: http://localhost:5173/
- 框架: Vite + Lit
- 开发服务器: Vite v8.0.8

### 9.2 服务验证

#### 后端验证

```bash
# 检查端口监听
netstat -ano | grep 18789

# 访问 Gateway API
curl http://127.0.0.1:18789/

# 查看进程详情
wmic process where "ProcessId=18936" get Name,CommandLine
```

#### 前端验证

```bash
# 检查端口监听
netstat -ano | grep 5173

# 访问前端页面
curl http://localhost:5173/

# 在浏览器中打开
# http://localhost:5173/
```

---

## 10. 扩展开发

### 10.1 创建新通道插件

位置: `extensions/channels/<channel-name>/`

需要实现:
- `openclaw.plugin.json` - 插件元数据
- `src/index.ts` - 插件入口
- 通道接口实现

### 10.2 创建新提供商插件

位置: `extensions/providers/<provider-name>/`

需要实现:
- Provider 接口
- 模型目录
- 认证处理

---

## 11. 快速参考

### 11.1 常用命令速查

```bash
# ========== 依赖安装 ==========
pnpm install                    # 安装所有依赖
pnpm --filter openclaw-control-ui install  # 仅安装 UI 依赖

# ========== 后端服务 ==========
# 开发模式启动
set NODE_OPTIONS=--max-old-space-size=8192
pnpm exec node --import tsx src/index.ts gateway --allow-unconfigured

# 生产构建
pnpm build
pnpm start

# ========== 前端 UI ==========
pnpm --filter openclaw-control-ui dev     # 启动开发服务器
pnpm --filter openclaw-control-ui build   # 构建前端

# ========== 测试与检查 ==========
pnpm test                       # 运行测试
pnpm lint                       # 代码检查
pnpm format                     # 代码格式化
pnpm format:check               # 格式检查

# ========== 进程管理 ==========
netstat -ano | grep 18789       # 查看后端端口
taskkill /F /PID <PID>          # 停止进程
```

### 11.2 重要文件路径

```
配置文件:
  .env                          # 环境变量配置
  openclaw.json                 # 主配置文件 (~/.openclaw/)
  
入口文件:
  src/index.ts                  # 后端入口
  ui/src/main.ts                # 前端入口
  openclaw.mjs                  # CLI 入口

构建输出:
  dist/                         # 后端构建输出
  dist/control-ui/              # 前端构建输出

日志:
  ~/.openclaw/logs/             # 日志目录
```

### 11.3 端口映射

| 端口 | 服务 | 环境 |
|------|------|------|
| 18789 | Gateway | 生产/开发 |
| 19001 | Gateway | 开发模式 (dev profile) |
| 5173 | Control UI | 开发服务器 |
| 自动分配 | Browser CDP | Chrome DevTools |

---

## 更新日志

### 2026-04-11
- ✅ 初始架构文档创建
- ✅ 添加完整的环境配置和启动命令说明
- ✅ 添加开发工作流和故障排查指南
- ✅ 记录当前运行服务状态

---

## 附录

### A. 相关资源

- **官方网站**: https://openclaw.ai
- **文档**: https://docs.openclaw.ai
- **GitHub**: https://github.com/openclaw/openclaw
- **Discord**: https://discord.gg/clawd
- **DeepWiki**: https://deepwiki.com/openclaw/openclaw

### B. 技术支持

- **FAQ**: https://docs.openclaw.ai/help/faq
- **Issue Tracker**: https://github.com/openclaw/openclaw/issues
- **更新指南**: https://docs.openclaw.ai/install/updating

### C. 许可证

MIT License - 详见 [LICENSE](LICENSE) 文件
