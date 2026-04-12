# OpenClaw 插件工具与 MCP 开发指南

## 目录

1. [架构概述](#架构概述)
2. [插件工具加载机制](#插件工具加载机制)
3. [MCP 集成架构](#mcp-集成架构)
4. [工具注册流程](#工具注册流程)
5. [开发指南](#开发指南)
6. [配置示例](#配置示例)
7. [API 参考](#api-参考)

---

## 架构概述

### 系统分层

```
┌─────────────────────────────────────────────────────────────┐
│                      Agent 运行层                            │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │   核心工具   │  │  插件工具    │  │  MCP 工具    │      │
│  │  (read/exec) │  │ (memory_xxx) │  │ (bundle_mcp) │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                    插件注册层                               │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  PluginRegistry                                       │  │
│  │  - tools: PluginToolEntry[]                          │  │
│  │  - channels: ChannelPlugin[]                         │  │
│  │  - providers: ProviderPlugin[]                       │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                   扩展插件层                                │
│  extensions/{id}/index.ts → definePluginEntry()             │
└─────────────────────────────────────────────────────────────┘
```

### 核心概念

| 概念 | 定义 | 位置 |
|------|------|------|
| **插件工具** | 由插件注册的 Agent 工具 | `extensions/*/index.ts` |
| **MCP 工具** | 通过 MCP 协议暴露的工具 | `.mcp.json` / `claude_desktop_config.json` |
| **工具工厂** | 返回工具或工具数组的函数 | `OpenClawPluginToolFactory` |
| **工具上下文** | 传递给工具工厂的执行上下文 | `OpenClawPluginToolContext` |

---

## 插件工具加载机制

### 1. 插件发现与加载

```typescript
// src/plugins/loader.ts
export function resolveRuntimePluginRegistry(
  options: PluginLoadOptions
): PluginRegistry | null
```

**加载流程**：

```
1. 扫描插件目录
   ├── extensions/ (工作区插件)
   ├── node_modules/@openclaw-*/ (已安装插件)
   └── ~/.openclaw/extensions/ (用户插件)

2. 读取插件清单
   └── openclaw.plugin.json → id, name, kind, entry

3. 动态导入插件模块
   └── jiti() → import(index.ts)

4. 执行插件注册
   └── plugin.register(api)

5. 收集注册的工具
   └── registry.tools: PluginToolEntry[]
```

### 2. 工具解析

```typescript
// src/plugins/tools.ts
export function resolvePluginTools(params: {
  context: OpenClawPluginToolContext;
  existingToolNames?: Set<string>;
  toolAllowlist?: string[];
  suppressNameConflicts?: boolean;
}): AnyAgentTool[]
```

**解析逻辑**：

```typescript
// 1. 检查插件是否启用
const normalized = normalizePluginsConfig(config.plugins);
if (!normalized.enabled) return [];

// 2. 遍历注册的工具工厂
for (const entry of registry.tools) {
  // 调用工厂函数获取工具
  const tools = entry.factory(context);

  // 处理可选工具（需要白名单）
  if (entry.optional) {
    const allowed = isOptionalToolAllowed({
      toolName: tool.name,
      pluginId: entry.pluginId,
      allowlist
    });
    if (!allowed) continue;
  }

  // 检查名称冲突
  if (existing.has(tool.name)) {
    context.logger.error(`工具名冲突: ${tool.name}`);
    continue;
  }

  // 添加工具元数据
  pluginToolMeta.set(tool, {
    pluginId: entry.pluginId,
    optional: entry.optional
  });

  tools.push(tool);
}
```

### 3. 工具元数据

```typescript
type PluginToolMeta = {
  pluginId: string;      // 所属插件 ID
  optional: boolean;     // 是否为可选工具
};

// 通过 WeakMap 关联
const pluginToolMeta = new WeakMap<AnyAgentTool, PluginToolMeta>();
```

---

## MCP 集成架构

### 1. MCP 配置来源

**三种配置来源**：

| 来源 | 文件路径 | 用途 |
|------|----------|------|
| **OpenClaw 原生** | `.mcp.json` | OpenClaw 项目配置 |
| **Claude Desktop** | `claude_desktop_config.json` | Claude Code 兼容 |
| **Cursor Bundle** | `.cursor/rules/mcp-servers.json` | Cursor 编辑器 |

### 2. MCP 配置结构

```typescript
// src/config/types.mcp.ts
type McpServerConfig = {
  // Stdio 传输（进程启动）
  command?: string;           // 可执行文件路径
  args?: string[];            // 命令行参数
  env?: Record<string, string>; // 环境变量
  cwd?: string;               // 工作目录

  // HTTP 传输（远程服务器）
  url?: string;               // 服务器 URL
  transport?: "sse" | "streamable-http";
  headers?: Record<string, string>;
  connectionTimeoutMs?: number;
};

type McpConfig = {
  servers?: Record<string, McpServerConfig>;
};
```

### 3. MCP 服务器类型

#### Stdio 服务器（本地进程）

```json
{
  "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "/path/to/allowed/files"],
      "env": {
        "NODE_ENV": "production"
      }
    }
  }
}
```

#### HTTP 服务器（远程）

```json
{
  "mcpServers": {
    "remote-tools": {
      "url": "https://api.example.com/mcp",
      "transport": "streamable-http",
      "headers": {
        "Authorization": "Bearer ${TOKEN}"
      },
      "connectionTimeoutMs": 30000
    }
  }
}
```

### 4. MCP 运行时

```typescript
// src/agents/pi-bundle-mcp-runtime.ts
export interface SessionMcpRuntime {
  // 获取工具目录
  getCatalog(): Promise<McpToolCatalog>;

  // 调用工具
  callTool(name: string, args: unknown): Promise<CallToolResult>;

  // 列出资源
  listResources(): Promise<Resource[]>;

  // 读取资源
  readResource(uri: string): Promise<string>;

  // 释放会话
  dispose(): Promise<void>;
}
```

**会话管理**：

```typescript
// 每个会话独立管理 MCP 连接
const runtime = createSessionMcpRuntime({
  sessionId: "session-uuid",
  sessionKey: "agent:main",
  workspaceDir: "/path/to/workspace"
});

// 按需连接 MCP 服务器
const catalog = await runtime.getCatalog();
// → 连接到所有配置的 MCP 服务器
// → 获取每个服务器的工具列表
// → 缓存结果以供后续使用
```

---

## 工具注册流程

### 1. 插件定义工具

```typescript
// extensions/my-plugin/index.ts
import { definePluginEntry } from "openclaw/plugin-sdk/plugin-entry";

export default definePluginEntry({
  id: "my-plugin",
  name: "My Plugin",
  description: "示例插件",
  kind: "tools",  // 插件类型

  register(api) {
    // 注册单个工具
    api.registerTool(
      (ctx) => ({
        name: "my_tool",
        description: "我的自定义工具",
        parameters: {
          type: "object",
          properties: {
            input: { type: "string", description: "输入参数" }
          },
          required: ["input"]
        },
        async execute(toolCallId, params) {
          return {
            content: [{ type: "text", text: `处理结果: ${params.input}` }]
          };
        }
      }),
      { names: ["my_tool", "my_tool_alias"] }  // 工具名称/别名
    );

    // 注册工具工厂（条件性创建）
    api.registerTool(
      (ctx) => {
        // 根据配置决定是否返回工具
        if (!ctx.config?.myPlugin?.enabled) {
          return null;
        }

        return {
          name: "conditional_tool",
          // ...
        };
      },
      { optional: true }  // 标记为可选工具
    );
  }
});
```

### 2. 工具上下文

```typescript
type OpenClawPluginToolContext = {
  config?: OpenClawConfig;           // 全局配置
  runtimeConfig?: OpenClawConfig;    // 运行时配置快照
  fsPolicy?: ToolFsPolicy;          // 文件系统策略
  workspaceDir?: string;             // 工作区目录
  agentDir?: string;                 // Agent 目录
  agentId?: string;                  // Agent ID
  sessionKey?: string;               // 会话键
  sessionId?: string;                // 会话 UUID
  browser?: {                        // 浏览器配置
    sandboxBridgeUrl?: string;
    allowHostControl?: boolean;
  };
  messageChannel?: string;           // 消息通道
  agentAccountId?: string;           // Agent 账户 ID
  deliveryContext?: DeliveryContext; // 投递上下文
  requesterSenderId?: string;        // 请求者 ID
  senderIsOwner?: boolean;           // 是否为所有者
  sandboxed?: boolean;               // 是否沙箱化
};
```

### 3. 工具执行流程

```
Agent 调用工具
    ↓
工具策略管道 (Tool Policy Pipeline)
    ├── 用户配置策略
    ├── Agent 配置策略
    ├── 组策略
    ├── 沙箱策略
    └── 子 Agent 策略
    ↓
BeforeToolCallHook
    ├── 循环检测
    └── 自定义钩子
    ↓
工具执行
    ↓
AbortSignal 检查
    ↓
返回结果
```

---

## 开发指南

### 开发插件工具

#### 步骤 1：创建插件目录

```bash
mkdir extensions/my-tools
cd extensions/my-tools
npm init -y
```

#### 步骤 2：配置 package.json

```json
{
  "name": "@openclaw/my-tools",
  "version": "1.0.0",
  "type": "module",
  "main": "index.ts",
  "openclaw": {
    "id": "my-tools",
    "name": "My Tools",
    "kind": "tools",
    "entry": "index.ts"
  },
  "dependencies": {
    "openclaw": "workspace:*"
  }
}
```

#### 步骤 3：实现工具

```typescript
// extensions/my-tools/index.ts
import { definePluginEntry } from "openclaw/plugin-sdk/plugin-entry";
import type { AnyAgentTool } from "openclaw/plugin-sdk/types";

interface ToolContext {
  apiKey?: string;
  baseUrl?: string;
}

function createMyTool(context: ToolContext): AnyAgentTool {
  return {
    name: "my_custom_tool",
    description: "执行自定义操作",

    parameters: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "搜索查询"
        },
        limit: {
          type: "number",
          description: "结果数量限制",
          default: 10
        }
      },
      required: ["query"]
    },

    async execute(toolCallId, params) {
      const { query, limit = 10 } = params;

      // 执行实际操作
      const results = await fetchResults(query, limit, context);

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(results, null, 2)
          }
        ]
      };
    }
  };
}

async function fetchResults(
  query: string,
  limit: number,
  context: ToolContext
) {
  // 实现具体的业务逻辑
  return { results: [] };
}

export default definePluginEntry({
  id: "my-tools",
  name: "My Tools",
  description: "自定义工具集",
  kind: "tools",

  register(api) {
    // 从配置读取 API 密钥
    const pluginConfig = api.config?.myTools || {};

    api.registerTool(
      (ctx) => createMyTool({
        apiKey: pluginConfig.apiKey as string,
        baseUrl: pluginConfig.baseUrl as string
      }),
      { names: ["my_custom_tool"] }
    );
  }
});
```

#### 步骤 4：配置工具权限

```yaml
# openclaw.config.yaml
plugins:
  my-tools:
    enabled: true
    # 插件特定配置
    apiKey: "${MY_API_KEY}"
    baseUrl: "https://api.example.com"

# 工具策略
agents:
  main:
    tools:
      allow:
        - "my_custom_tool"  # 允许特定工具
        - "group:plugins"   # 或允许所有插件工具
```

### 开发 MCP 服务器

#### 方式 1：Stdio 服务器

```typescript
// mcp-server.ts
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema
} from "@modelcontextprotocol/sdk/types.js";

const server = new Server(
  { name: "my-mcp-server", version: "1.0.0" },
  { capabilities: { tools: {} } }
);

// 注册工具列表
server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: "calculate",
      description: "执行计算",
      inputSchema: {
        type: "object",
        properties: {
          expression: {
            type: "string",
            description: "数学表达式"
          }
        },
        required: ["expression"]
      }
    }
  ]
}));

// 处理工具调用
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  if (name === "calculate") {
    try {
      // 安全地评估表达式
      const result = Function('"use strict"; return (' + args.expression + ')')();

      return {
        content: [{
          type: "text",
          text: String(result)
        }]
      };
    } catch (error) {
      return {
        content: [{
          type: "text",
          text: `Error: ${error.message}`
        }],
        isError: true
      };
    }
  }

  return {
    content: [{ type: "text", text: `Unknown tool: ${name}` }],
    isError: true
  };
});

// 启动服务器
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch(console.error);
```

#### 配置 MCP 服务器

```json
{
  "mcpServers": {
    "calculator": {
      "command": "node",
      "args": ["mcp-server.ts"],
      "cwd": "/path/to/server"
    }
  }
}
```

#### 方式 2：HTTP 服务器

```typescript
// mcp-http-server.ts
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js";
import { createServer } from "http";

const server = new Server({
  name: "my-http-mcp-server",
  version: "1.0.0"
}, {
  capabilities: { tools: {} }
});

// ... 注册处理器 ...

const httpServer = createServer((req, res) => {
  if (req.url === '/sse') {
    const transport = new SSEServerTransport('/message', res);
    server.connect(transport);
  }
});

httpServer.listen(3000);
```

#### 配置 HTTP MCP 服务器

```json
{
  "mcpServers": {
    "remote-calculator": {
      "url": "http://localhost:3000/sse",
      "transport": "sse"
    }
  }
}
```

---

## 配置示例

### 完整的插件配置

```yaml
# openclaw.config.yaml
plugins:
  # 启用/禁用所有插件
  enabled: true

  # 特定插件配置
  memory-core:
    enabled: true
    dreaming:
      enabled: true
      cron: "0 2 * * *"

  browser:
    enabled: true
    sandbox:
      enabled: true

  # 自定义插件
  my-tools:
    enabled: true
    apiKey: "${MY_API_KEY}"
    baseUrl: "https://api.example.com"

# Agent 工具策略
agents:
  main:
    tools:
      # 允许列表
      allow:
        - read
        - write
        - edit
        - exec
        - memory_search
        - memory_get
        - my_custom_tool
        - "group:plugins"  # 所有插件工具

      # 拒绝列表
      deny:
        - dangerous_tool

      # 沙箱配置
      fs:
        workspaceOnly: true
```

### MCP 配置示例

```json
{
  "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-filesystem",
        "/path/to/workspace"
      ],
      "env": {
        "NODE_ENV": "production"
      }
    },
    "brave-search": {
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-brave-search"
      ],
      "env": {
        "BRAVE_API_KEY": "${BRAVE_API_KEY}"
      }
    },
    "github": {
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-github"
      ],
      "env": {
        "GITHUB_TOKEN": "${GITHUB_TOKEN}"
      }
    },
    "postgres": {
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-postgres",
        "postgresql://user:pass@localhost:5432/db"
      ]
    },
    "remote-tools": {
      "url": "https://api.example.com/mcp",
      "transport": "streamable-http",
      "headers": {
        "Authorization": "Bearer ${API_TOKEN}"
      },
      "connectionTimeoutMs": 30000
    }
  }
}
```

### Claude Desktop 兼容配置

```json
{
  "mcpServers": {
    "openclaw-plugin-tools": {
      "command": "node",
      "args": [
        "--import",
        "tsx",
        "src/mcp/plugin-tools-serve.ts"
      ],
      "cwd": "/path/to/openclaw"
    }
  }
}
```

---

## API 参考

### 核心 API

```typescript
// 插件入口定义
function definePluginEntry(
  definition: OpenClawPluginDefinition
): OpenClawPluginModule;

// 插件定义接口
interface OpenClawPluginDefinition {
  id: string;                    // 插件唯一标识
  name: string;                  // 显示名称
  description?: string;          // 描述
  version?: string;              // 版本号
  kind: PluginKind;              // 插件类型
  minVersion?: string;           // 最低 OpenClaw 版本
  register: (api: OpenClawPluginApi) => void | Promise<void>;
}

// 插件 API
interface OpenClawPluginApi {
  readonly id: string;
  readonly name: string;
  readonly version?: string;
  readonly config: OpenClawConfig;
  readonly runtime: PluginRuntime;
  readonly logger: PluginLogger;

  // 注册工具
  registerTool(
    factory: OpenClawPluginToolFactory,
    options?: OpenClawPluginToolOptions
  ): void;

  // 注册其他资源
  registerHook(...): void;
  registerChannel(...): void;
  registerProvider(...): void;
  registerCommand(...): void;
  registerCli(...): void;
  registerGatewayMethod(...): void;
  registerMemoryCapability(...): void;
  // ... 更多注册方法
}
```

### 工具接口

```typescript
// Agent 工具接口
interface AgentTool<TParams = unknown, TResult = unknown> {
  name: string;
  description?: string;
  parameters?: JSONSchemaDefinition;
  execute: (
    toolCallId: string,
    params: TParams
  ) => Promise<ToolResult<TResult>>;
}

// 工具结果
interface ToolResult<T = unknown> {
  content: ToolContent[];
  isError?: boolean;
  metadata?: Record<string, unknown>;
}

type ToolContent =
  | { type: "text"; text: string }
  | { type: "image"; data: string; mimeType?: string }
  | { type: "resource"; uri: string };
```

### MCP SDK 类型

```typescript
// @modelcontextprotocol/sdk
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ListResourcesRequestSchema,
  ReadResourceRequestSchema
} from "@modelcontextprotocol/sdk/types.js";

// 工具定义
interface Tool {
  name: string;
  description: string;
  inputSchema: JSONSchema;
}

// 资源定义
interface Resource {
  uri: string;
  name: string;
  description?: string;
  mimeType?: string;
}
```

---

## 最佳实践

### 1. 工具设计原则

- **幂等性**：相同输入产生相同输出
- **原子性**：工具操作要么完全成功，要么完全失败
- **可验证**：提供清晰的错误信息和返回值
- **安全性**：验证输入，避免注入攻击

### 2. 性能优化

- **延迟加载**：使用工具工厂按需创建工具
- **连接池**：复用 MCP 服务器连接
- **缓存**：缓存频繁调用的工具结果
- **超时**：为工具执行设置合理超时

### 3. 错误处理

```typescript
async function executeTool(toolCallId: string, params: unknown) {
  try {
    // 验证参数
    const validated = validateParams(params);

    // 执行操作
    const result = await performOperation(validated);

    return { content: [{ type: "text", text: result }] };
  } catch (error) {
    // 返回错误而非抛出异常
    return {
      content: [{
        type: "text",
        text: `Error: ${error.message}`
      }],
      isError: true
    };
  }
}
```

### 4. 安全考虑

- **路径遍历**：验证文件路径在允许范围内
- **命令注入**：避免直接拼接用户输入到命令
- **资源限制**：限制 CPU、内存、网络使用
- **敏感信息**：不在日志或错误消息中泄露密钥

### 5. 测试策略

```typescript
// 单元测试示例
import { describe, it, expect } from "vitest";

describe("my-tool", () => {
  it("should process valid input", async () => {
    const tool = createMyTool({ apiKey: "test" });
    const result = await tool.execute("test-1", {
      query: "test"
    });

    expect(result.isError).toBe(false);
    expect(result.content[0].type).toBe("text");
  });

  it("should handle invalid input", async () => {
    const tool = createMyTool({ apiKey: "test" });
    const result = await tool.execute("test-2", {});

    expect(result.isError).toBe(true);
  });
});
```

---

## 调试与监控

### 启用调试日志

```bash
# 设置环境变量
export OPENCLAW_DEBUG=plugins,mcp
export OPENCLAW_PLUGIN_LOAD_PROFILE=1

# 运行 OpenClaw
pnpm dev
```

### 查看插件状态

```bash
# 列出所有插件
pnpm openclaw plugins list

# 查看插件详情
pnpm openclaw plugins status my-plugin

# 重新加载插件
pnpm openclaw plugins reload
```

### MCP 连接诊断

```bash
# 测试 MCP 服务器连接
pnpm openclaw doctor mcp

# 查看 MCP 工具目录
pnpm openclaw mcp list-tools
```

---

## 参考资源

- **OpenClaw 文档**: https://docs.openclaw.ai
- **MCP 协议规范**: https://modelcontextprotocol.io
- **插件 SDK**: `src/plugin-sdk/`
- **示例插件**: `extensions/*/`
- **MCP 实现**: `src/agents/pi-bundle-mcp-*.ts`
