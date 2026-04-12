# CLAUDE.md

本文件为 Claude Code (claude.ai/code) 在此代码库中工作时提供指导。

## 仓库概述

**OpenClaw** 是一个运行在您自己的设备上的个人 AI 助手，支持多通道消息集成（WhatsApp、Telegram、Slack、Discord、飞书等）。它由 Gateway 服务器、Agent 运行时、可扩展的通道插件、提供商插件和原生应用（iOS、Android、macOS、Web UI）组成。

**核心架构**：代码库围绕严格的插件/扩展边界组织。核心（`src/`）必须保持与扩展无关。扩展（通道、提供商、工具）只能通过公共 Plugin SDK 契约（`openclaw/plugin-sdk/*`）、清单元数据和文档化的运行时助手与核心通信。

### 最近新增功能

**Gateway UI 前端优化**（2025年）：
- **飞书专用配置界面**：`ui/src/ui/views/channels.feishu.ts` - 专为飞书 Channel 提供的在线配置 UI
  - 支持 App ID、App Secret、连接模式（WebSocket/Webhook）配置
  - 集成安全策略（DM 策略、群组策略、@机器人设置）
  - 通过 Gateway Protocol 的 `config.set` 接口实时保存配置
  - 移除了其他 Channel 的 UI，专注飞书对接体验
- **前端 Channel 架构**：
  - 主文件：`ui/src/ui/views/channels.ts` - 只保留飞书 Channel 显示
  - 类型定义：`ui/src/ui/views/channels.types.ts` - `ChannelsProps` 接口
  - 状态管理：`ui/src/ui/app-channels.ts` - `handleFeishuSaveConfig` 方法
  - 应用绑定：`ui/src/ui/app.ts`、`ui/src/ui/app-render.ts`
- **飞书插件已集成**：`extensions/feishu/` - 完整的飞书企业自建应用支持
  - WebSocket/Webhook 双模式支持
  - 25+ 适配器（消息发送、接收、目录、卡片交互等）
  - 配置 Schema：`extensions/feishu/src/config-schema.ts`

**配置文件位置**：
- 主配置：`~/.openclaw/openclaw.json`
- 账号配置：`~/.openclaw/agents/main/agent/models.json`
- Windows 路径：`C:\Users\<用户名>\.openclaw\`

**前端 UI 技术栈**：
- 框架：Lit（Web Components）
- 状态管理：响应式状态 + 回调模式
- 配置接口：Gateway Protocol v3 (`config.get`、`config.set`)
- 实时更新：通过 `onConfigFormChange` 回调更新表单状态

**Polymarket Autopilot 集成**（2026年4月）：
- **纸面交易系统**：`skills/polymarket-autopilot/SKILL.md` - Polymarket 预测市场自动纸面交易
  - 支持三种交易策略：TAIL（对冲极端事件）、BONDING（流动性收益）、SPREAD（套利）
  - 飞书集成：每日交易报告和紧急通知（使用飞书机器人）
  - 数据库记录：所有交易记录、投资组合跟踪、每日报告
  - Cron 调度：每 15 分钟市场监控、每日 9AM 报告生成
  - 安全规则：最大持仓 $500、每日最大损失 $200、仅纸面交易（无真实资金）
- **配置文件**：
  - 技能定义：`skills/polymarket-autopilot/SKILL.md`
  - 快速设置脚本：`setup-polymarket.js`
  - 数据库 Schema：paper_trades、portfolio、daily_reports 三张表
- **环境变量需求**：
  - `FEISHU_APP_ID`：飞书应用 ID
  - `FEISHU_APP_SECRET`：飞书应用密钥
  - `POLYMARKET_DB_PATH`：SQLite 数据库路径
- **飞书配置**：
  - App ID: cli_a951f5ee3f385cb2
  - 连接模式: WebSocket
  - 群组策略: open（允许所有群组）

**最近修复内容**（2026年4月）：
- 修复 TypeScript 编译错误：
  - 修正 `channels.feishu.ts` 导入路径（`ChannelsProps` 从 `./channels.types.ts` 导入）
  - 修复 `channels.types.ts` 中的 `ChannelKey` 类型定义，恢复所有 Channel 支持
  - 添加缺失的 `ChannelsProps` 属性（`onConfigPatch`、WhatsApp 相关属性）
  - 在 `app-view-state.ts` 中添加 `volcengineConfig`、`volcengineLoading`、`volcengineSaving` 状态
- Channel UI 策略调整：
  - `channels.ts` 中隐藏非飞书 Channel（返回空模板），而非完全移除
  - 保留所有 Channel 类型和状态管理，仅在前端显示时隐藏
  - 这样既保持了代码兼容性，又简化了用户界面

## 基本命令

### 开发命令
```bash
# 安装依赖（pnpm workspace，包含 105+ 个项目）
pnpm install

# 在开发模式下运行 CLI（使用 Bun/tsx 执行 TypeScript）
pnpm openclaw [...args]        # 通过 Bun 运行
pnpm dev                      # 开发网关模式

# 类型检查和构建
pnpm tsgo                     # TypeScript 检查（快速本地模式）
pnpm build                    # 完整生产构建（需要 4GB+ 内存）

# 代码检查和格式化
pnpm check                    # Oxlint + Oxfmt 检查（本地开发门禁）
pnpm format                   # 格式检查
pnpm format:fix               # 应用格式化
pnpm lint                     # 运行代码检查工具
```

### 测试命令
```bash
# 主测试套件
pnpm test                     # Vitest 单元测试
pnpm test:coverage            # 覆盖率报告
pnpm test:fast                # 快速单元测试

# 扩展/插件测试
pnpm test:extension <id>       # 测试特定扩展
pnpm test:extension --list    # 列出可用扩展
pnpm test:contracts           # 插件和通道契约测试
pnpm test:contracts:channels  # 仅通道契约
pnpm test:contracts:plugins   # 仅插件契约
pnpm test:channels            # 通道测试
pnpm test:extensions          # 扩展测试

# 单个测试
pnpm exec node --import tsx scripts/run-vitest.mjs run --config vitest.config.ts path/to/test.test.ts

# Live 测试（需要真实 API 密钥）
OPENCLAW_LIVE_TEST=1 pnpm test:live
LIVE=1 pnpm test:live          # 包含提供商 live 测试
pnpm test:docker:live-models  # Docker 环境 live 测试
```

### Gateway 开发
```bash
# Gateway 开发模式（跳过通道加载）
pnpm gateway:dev              # 跳过通道启动 Gateway
pnpm gateway:dev:reset        # 重置状态启动

# Gateway 监听模式（自动重载源码/配置更改）
pnpm gateway:watch

# 验证门禁
pnpm check                     # 本地开发门禁（Oxlint + TypeScript + 边界检查）
pnpm check:docs                # 文档检查
pnpm release:check             # 发布前完整检查
```

### 验证门禁
- **本地开发门禁**：`pnpm check` - 编辑周期的快速循环
- **合并门禁**：`pnpm check && pnpm test && pnpm build`（针对影响构建的更改）
- **CI 门禁**：由工作流强制执行（`check`、`check-additional`、`build-smoke`）

### 快速提交模式
```bash
# 跳过预提交钩子的仓库范围检查（用于已手动验证的中间提交）
FAST_COMMIT=1 git commit ...
```

## 架构边界（关键）

### 插件/扩展边界
扩展（通道、提供商、工具）只能从以下位置导入：
- `openclaw/plugin-sdk/*` - 公共 Plugin SDK 子路径
- 扩展内的本地 `api.ts` / `runtime-api.ts` 桶文件
- 通过 `openclaw.plugin.json` 的清单元数据

扩展不得：
- 直接从 `src/**` 导入
- 从另一个扩展的 `src/**` 导入
- 使用退出其包根目录的相对导入
- 在核心中添加硬编码的扩展/提供商/通道 ID 列表
- 通过 `openclaw/plugin-sdk/<extension>` 自导入（使用本地桶文件）

**文档**：`docs/plugins/architecture.md`、`docs/plugins/sdk-overview.md`
**定义文件**：`src/plugin-sdk/core.ts`、`src/plugin-sdk/plugin-entry.ts`、`src/plugins/types.ts`

### 测试边界规则
- 扩展拥有的行为覆盖 → 保留在拥有的扩展包中
- 核心测试 → 断言通用契约，而非扩展内部
- 共享测试助手 → 使用 `src/test-utils/bundled-plugin-public-surface.ts`
- 核心测试不得深度导入捆绑插件的 `src/**` 文件
- 测试性能：避免在 `beforeEach` 中使用 `vi.resetModules()` + `await import()`（对于重模块）
- 使用专用 `*.runtime.ts` 边界来包装昂贵的运行时回退工作

### 通道边界
- `src/channels/**` = 核心通道实现
- 插件作者需要新的接缝 → 添加到 Plugin SDK，而非通道内部
- 重构通道相关逻辑时，考虑所有内置 + 扩展通道
- 核心通道：`src/telegram`、`src/discord`、`src/slack`、`src/signal`、`src/imessage`、`src/web`
- 捆绑的插件通道：workspace 插件树（Matrix、Zalo、Voice Call 等）

### 提供商/模型边界
- 核心拥有通用推理循环
- 提供商插件通过注册和类型化钩子拥有提供商特定行为
- 避免从无关的核心代码临时读取 `plugins.entries.<id>.config`
- 供应商拥有的工具和设置属于拥有它的插件

### Gateway 协议边界
- 协议更改即契约更改
- 优先使用增量演进；不兼容的更改需要明确的版本控制
- **定义**：`src/gateway/protocol/schema.ts`

## 模块组织

### 源代码结构
```
src/
├── cli/                    # CLI 命令定义和连接
├── commands/               # 命令实现（agent、gateway 等）
├── gateway/                # Gateway 服务器 + 协议
│   └── protocol/          # 类型化的 Gateway 线协议
├── agents/                 # Agent 运行时和编排
├── channels/               # 核心通道实现
│   └── plugins/           # 通道插件类型/契约
├── plugins/                # 插件发现、加载器、注册表
├── plugin-sdk/             # 公共插件契约（导出到扩展）
├── acp/                    # Agent Control Protocol (ACP)
├── media/                  # 媒体处理管道
├── tools/                  # 内置工具（browser、canvas、cron 等）
├── sessions/               # 会话管理
├── config/                 # 配置管理
├── security/               # 安全策略（SSRF、auth）
├── infra/                  # 基础设施工具
├── extensions/             # 扩展插件（providers、channels、tools）
└── index.ts / entry.ts     # 入口点
```

### 捆绑的 Workspace 插件
代码库包含 workspace 插件，它们作为示例并用于第三方插件开发。这些插件位于 workspace 插件树中（不在 `src/` 下）。

**关键规则**：保持插件 ID 在 `openclaw.plugin.json:id`、默认 workspace 文件夹名称和包名称（`@openclaw/<id>` 或批准的后缀形式）之间对齐。

## 导入边界规则

### 对于核心代码（`src/**`）
- 不得从 `extensions/**` 生产代码导入
- 在测试中使用 `src/test-utils/bundled-plugin-public-surface.ts` 访问捆绑插件的公共表面
- 保持核心与扩展无关 - 添加捆绑/第三方扩展不应需要无关的核心编辑

### 对于扩展代码
- 仅从 `openclaw/plugin-sdk/*`、本地 `api.ts`/`runtime-api.ts` 导入
- 不得使用退出扩展包根目录的相对导入
- 在扩展内部，不得通过 `openclaw/plugin-sdk/<extension>` 导入同一扩展 - 使用本地桶文件

### 对于测试代码
- 扩展拥有的行为覆盖 → 保留在拥有的扩展包中
- 核心测试 → 断言通用契约，而非扩展内部
- 共享测试助手 → 使用 `src/test-utils/bundled-plugin-public-surface.ts`，而非硬编码的 `extensions/**` 路径

## 响应中的文件引用

仅使用仓库根目录相对路径（例如 `src/telegram/index.ts:80`）。永远不要使用绝对路径或 `~/...`。

## 配置和模式更改

更改公共配置表面时：
1. 更新导出的配置类型
2. 更新 zod/schema 表面
3. 运行 `pnpm config:docs:gen` 并提交 `.sha256` 哈希文件
4. 更新模式帮助/标签和生成的元数据

更改 Plugin SDK 表面时：
1. 更新 `docs/plugins/*`
2. 更新 `scripts/lib/plugin-sdk-entrypoints.json`
3. 运行 `pnpm plugin-sdk:api:gen` 并提交 `.sha256` 哈希文件
4. 保持 `package.json` 导出对齐

## 编码约定

- **语言**：TypeScript (ESM)，首选严格类型，避免 `any`
- **格式化**：Oxlint + Oxfmt（在 `.oxlintrc.json`、`.oxfmtrc.jsonc` 中配置）
- **测试**：共位的 `*.test.ts` 文件
- **命名**：产品/文档使用 "OpenClaw"；CLI、包、路径、配置键使用 `openclaw`
- **禁止原型突变**：使用显式继承/组合；永远不要 `Class.prototype.method = ...`
- **确定性排序**：从映射/集合/注册表组装模型/工具负载的代码必须使排序确定性，以保持提示缓存稳定性
- **封闭错误联合**：首选封闭错误代码联合，而非基于 `error: string` 的分支
- **动态导入边界**：不要混合 `await import("x")` 和静态 `import ... from "x"`（创建专用的 `*.runtime.ts` 边界）
- **扩展自导入限制**：在扩展包内，不要通过 `openclaw/plugin-sdk/<extension>` 自导入（使用本地桶文件）
- **扩展包边界**：不得使用解析到扩展包根目录外的相对导入

## 提示缓存稳定性（关键）

将提示缓存稳定性视为正确性/性能关键，而非装饰性：

- 从映射、集合、注册表、插件列表、MCP 目录、文件系统读取或网络结果组装模型或工具负载的代码必须在构建请求前使排序确定性
- 不要在每个回合重写较旧的脚本/历史字节，除非有意使缓存的前缀无效
- 如果需要截断或压缩，优先先突变最新的或尾部内容，以便缓存前缀尽可能长时间保持字节相同
- 对于缓存敏感的更改，需要回归测试来证明回合到回合的前缀稳定性或确定性请求组装

## 内存和性能约束

- **保持文件在 ~700 LOC 以下**，当它提高清晰度/可测试性时
- **提示缓存稳定性**：尽可能保留最近的提示字节；截断时优先使用尾部突变
- **延迟加载**：创建专用的 `*.runtime.ts` 边界；不要为同一模块混合静态/动态导入
- **延迟加载重构后**：运行 `pnpm build` 并检查 `[INEFFECTIVE_DYNAMIC_IMPORT]` 警告

## 预提交和验证

- 预提交钩子先运行 `pnpm format`，然后运行 `pnpm check`
- `FAST_COMMIT=1 git commit ...` 跳过钩子的仓库范围检查，以加快中间提交（在手动运行等效验证时使用）
- 对于范围狭窄的更改，首选直接验证所触及行为的范围狭窄的测试
- 硬门禁：如果更改影响构建输出、打包、延迟加载或发布表面，在推送到 `main` 之前 `pnpm build` 必须通过

## 参考资料

- **文档**：https://docs.openclaw.ai
- **贡献指南**：`CONTRIBUTING.md`
- **仓库指南**：`AGENTS.md`
- **边界指南**：`src/plugin-sdk/AGENTS.md`、`src/plugins/AGENTS.md`、`src/channels/AGENTS.md`
- **Discord**：https://discord.gg/clawd
- **GitHub**：https://github.com/openclaw/openclaw

## 文档维护说明

**重要**：每次对项目进行重大功能添加、架构调整或配置变更时，必须更新本文档的对应部分：

1. **新增功能**：在"最近新增功能"部分记录
   - 功能描述和用途
   - 涉及的核心文件路径
   - 配置方式和示例
   - 与其他模块的集成关系

2. **架构变更**：更新相关架构边界说明
   - 插件/扩展边界的调整
   - 新增的 SDK 契约
   - 协议变更说明

3. **配置变更**：记录新增的配置项
   - 配置文件位置
   - 配置项含义和默认值
   - 迁移指南

4. **开发命令**：新增有用的开发命令
   - 测试命令
   - 构建命令
   - 验证命令

**维护原则**：
- 保持文档与代码同步更新
- 删除已废弃的功能说明
- 补充实际使用中发现的注意事项
- 记录来源：`kaifa/` 文件夹下的开发文档（飞书对接、Channel 规范等）

## 版本记录规范
### 存档（当我说"存档"或"提交"或"保存"时）
1. 运行 git diff 检查本次改动
2. 执行 git add . 和 git commit（根据改动自动生成备注）
3. 在 CHANGELOG.md 顶部添加记录。注意！一定要按照下方格式记录：
   ## YYYY-MM-DD HH:mm
   - 改动内容

### 回退（当我说"回退"或"撤销"时）
1. 先告诉我会回退到哪个版本（显示上一次的提交信息）
2. 等我确认后再执行回退
3. 回退后在 CHANGELOG.md 顶部记录。注意！一定要按照下方格式记录：
   ## YYYY-MM-DD HH:mm
   - 回退：撤销了 xxx 改动

### 查看历史（当我说"历史"或"记录"时）
显示最近 5 次提交的简要信息

## 同步更新规范
 当本文件进行更新和有内容变动时，将内容同步更新到README.md文件中
