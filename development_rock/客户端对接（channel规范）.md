# OpenClaw Channel 插件开发规范

## 目录
1. [概述](#概述)
2. [Channel 架构](#channel-架构)
3. [核心接口契约](#核心接口契约)
4. [适配器详解](#适配器详解)
5. [消息流转](#消息流转)
6. [开发指南](#开发指南)
7. [配置规范](#配置规范)
8. [实例分析](#实例分析)
9. [最佳实践](#最佳实践)

---

## 概述

### 什么是 Channel Plugin？

**Channel Plugin** 是 OpenClaw 中连接外部消息平台的插件模块。每个 Channel 负责与特定消息平台（如 Telegram、Discord、Slack）进行双向通信。

### Channel 的职责

```
┌─────────────────────────────────────────────────────────────────┐
│                      Channel Plugin                             │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │                    输入 (Inbound)                        │   │
│  │  • 接收平台消息 (Webhook/WebSocket/轮询)               │   │
│  │  • 解析消息格式                                         │   │
│  │  • 转换为标准 InboundEnvelope                            │   │
│  │  • 路由到正确的 Agent                                    │   │
│  └─────────────────────────────────────────────────────────┘   │
│                          │                                     │
│                          ▼                                     │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │              Agent 处理 (Gateway)                       │   │
│  └─────────────────────────────────────────────────────────┘   │
│                          │                                     │
│                          ▼                                     │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │                   输出 (Outbound)                        │   │
│  │  • 接收 Agent 响应                                       │   │
│  │  • 格式化为平台特定格式                                  │   │
│  │  • 发送到平台 API                                        │   │
│  │  • 处理媒体、附件等                                       │   │
│  └─────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

### 内置 Channel 列表

| Channel ID | 名称 | 源码位置 |
|------------|------|----------|
| `telegram` | Telegram Bot | `extensions/telegram/` |
| `discord` | Discord Bot | `src/discord/` |
| `slack` | Slack App | `src/slack/` |
| `whatsapp` | WhatsApp Business | `extensions/whatsapp/` |
| `signal` | Signal Messenger | `extensions/signal/` |
| `imessage` | iMessage (macOS) | `src/imessage/` |
| `web` | Web UI | `apps/web/` |

---

## Channel 架构

### 分层架构

```
┌─────────────────────────────────────────────────────────────────┐
│                     外部消息平台                                │
│                  (Telegram/Discord/...)                        │
└─────────────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────────┐
│                   Channel Plugin                               │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │              Platform Adapter 层                         │   │
│  │  • 平台 API 调用                                         │   │
│  │  • Webhook 处理                                          │   │
│  │  • 消息格式转换                                          │   │
│  └─────────────────────────────────────────────────────────┘   │
│                          │                                     │
│                          ▼                                     │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │              Channel Contract 层                         │   │
│  │  • 实现 ChannelPlugin 接口                               │   │
│  │  • 提供标准化的适配器                                    │   │
│  │  • 配置解析和验证                                        │   │
│  └─────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────────┐
│                      OpenClaw Gateway                           │
│  • 消息路由                                                   │
│  • Agent 执行                                                │
│  • 会话管理                                                   │
└─────────────────────────────────────────────────────────────────┘
```

---

## 核心接口契约

### ChannelPlugin 接口定义

```typescript
// src/channels/plugins/types.plugin.ts

export interface ChannelPlugin<
  ResolvedAccount = any,
  Probe = unknown,
  Audit = unknown
> {
  // ========== 基本信息 ==========
  
  /**
   * Channel 唯一标识符
   * 例如: "telegram", "discord", "slack"
   */
  id: ChannelId;
  
  /**
   * Channel 元数据
   * 用于文档、UI 显示等
   */
  meta: ChannelMeta;
  
  /**
   * Channel 能力声明
   * 声明该 Channel 支持哪些功能
   */
  capabilities: ChannelCapabilities;
  
  // ========== 配置相关 ==========
  
  /**
   * 配置适配器 - 必需
   * 处理账号配置、状态查询等
   */
  config: ChannelConfigAdapter<ResolvedAccount>;
  
  /**
   * 配置模式 (可选)
   * 用于配置验证和 UI 生成
   */
  configSchema?: ChannelConfigSchema;
  
  /**
   * 设置适配器 (可选)
   * 处理账号设置流程
   */
  setup?: ChannelSetupAdapter;
  
  // ========== 安全相关 ==========
  
  /**
   * 安全适配器 (可选)
   * 处理 DM/群组安全策略
   */
  security?: ChannelSecurityAdapter<ResolvedAccount>;
  
  /**
   * 配对适配器 (可选)
   * 处理设备配对流程
   */
  pairing?: ChannelPairingAdapter;
  
  // ========== 消息发送 ==========
  
  /**
   * 出站适配器 (必需)
   * 处理消息发送到平台
   */
  outbound?: ChannelOutboundAdapter;
  
  // ========== 状态监控 ==========
  
  /**
   * 状态适配器 (推荐)
   * 提供账号状态、健康检查等
   */
  status?: ChannelStatusAdapter<ResolvedAccount, Probe, Audit>;
  
  // ========== Gateway 集成 ==========
  
  /**
   * Gateway 适配器 (可选)
   * 处理账号启动/停止
   */
  gateway?: ChannelGatewayAdapter<ResolvedAccount>;
  
  /**
   * 认证适配器 (可选)
   * 处理登录流程
   */
  auth?: ChannelAuthAdapter;
  
  // ========== 其他适配器 ==========
  
  groups?: ChannelGroupAdapter;
  mentions?: ChannelMentionAdapter;
  commands?: ChannelCommandAdapter;
  lifecycle?: ChannelLifecycleAdapter;
  secrets?: ChannelSecretsAdapter;
  allowlist?: ChannelAllowlistAdapter;
  doctor?: ChannelDoctorAdapter;
  bindings?: ChannelConfiguredBindingProvider;
  conversationBindings?: ChannelConversationBindingSupport;
  streaming?: ChannelStreamingAdapter;
  threading?: ChannelThreadingAdapter;
  messaging?: ChannelMessagingAdapter;
  agentPrompt?: ChannelAgentPromptAdapter;
  directory?: ChannelDirectoryAdapter;
  resolver?: ChannelResolverAdapter;
  actions?: ChannelMessageActionAdapter;
  heartbeat?: ChannelHeartbeatAdapter;
  approvalCapability?: ChannelApprovalCapability;
  
  // ========== 工具和向导 ==========
  
  /**
   * Channel 提供的 Agent 工具 (可选)
   */
  agentTools?: ChannelAgentToolFactory | ChannelAgentTool[];
  
  /**
   * 设置向导 (可选)
   */
  setupWizard?: ChannelSetupWizard;
}
```

### ChannelMeta 元数据

```typescript
export interface ChannelMeta {
  /** Channel 唯一标识符 */
  id: ChannelId;
  
  /** 显示名称 */
  label: string;
  
  /** 选择器中的显示名称 */
  selectionLabel: string;
  
  /** 文档路径 */
  docsPath: string;
  
  /** 文档链接文本 */
  docsLabel?: string;
  
  /** 简短描述 */
  blurb: string;
  
  /** 排序权重 */
  order?: number;
  
  /** 别名 */
  aliases?: readonly string[];
  
  /** 系统图标名称 */
  systemImage?: string;
  
  /** 是否支持 Markdown */
  markdownCapable?: boolean;
  
  /** 暴露控制 */
  exposure?: ChannelExposure;
}
```

### ChannelCapabilities 能力声明

```typescript
export interface ChannelCapabilities {
  /** 支持的聊天类型 */
  chatTypes: Array<ChatType | "thread">;
  
  /** 是否支持投票 */
  polls?: boolean;
  
  /** 是否支持表情反应 */
  reactions?: boolean;
  
  /** 是否支持编辑消息 */
  edit?: boolean;
  
  /** 是否支持撤回消息 */
  unsend?: boolean;
  
  /** 是否支持回复 */
  reply?: boolean;
  
  /** 是否支持特效 */
  effects?: boolean;
  
  /** 是否支持群组管理 */
  groupManagement?: boolean;
  
  /** 是否支持话题/线程 */
  threads?: boolean;
  
  /** 是否支持媒体 */
  media?: boolean;
  
  /** 是否支持原生命令 */
  nativeCommands?: boolean;
  
  /** 是否需要阻止流式响应 */
  blockStreaming?: boolean;
}
```

---

## 适配器详解

### 1. ChannelConfigAdapter (配置适配器) - 必需

处理账号配置、解析和状态管理。

```typescript
export interface ChannelConfigAdapter<ResolvedAccount> {
  /**
   * 列出所有配置的账号 ID
   */
  listAccountIds: (cfg: OpenClawConfig) => string[];
  
  /**
   * 解析账号配置
   * @param cfg - 完整配置
   * @param accountId - 账号 ID (null 表示默认账号)
   * @returns 解析后的账号配置
   */
  resolveAccount: (
    cfg: OpenClawConfig,
    accountId?: string | null
  ) => ResolvedAccount;
  
  /**
   * 检查账号是否已配置 (可选)
   */
  isConfigured?: (
    account: ResolvedAccount,
    cfg: OpenClawConfig
  ) => boolean | Promise<boolean>;
  
  /**
   * 检查账号是否已启用 (可选)
   */
  isEnabled?: (
    account: ResolvedAccount,
    cfg: OpenClawConfig
  ) => boolean;
  
  /**
   * 描述账号状态 (可选)
   */
  describeAccount?: (
    account: ResolvedAccount,
    cfg: OpenClawConfig
  ) => ChannelAccountSnapshot;
}
```

**实现示例**：

```typescript
const telegramConfigAdapter: ChannelConfigAdapter<ResolvedTelegramAccount> = {
  listAccountIds: (cfg) => {
    const accounts = cfg.channels?.telegram?.accounts;
    if (!accounts) return [];
    return Object.keys(accounts);
  },
  
  resolveAccount: (cfg, accountId) => {
    const id = accountId || "default";
    const account = cfg.channels?.telegram?.accounts?.[id];
    if (!account) {
      throw new Error(`Telegram account "${id}" not found`);
    }
    return {
      id,
      botToken: account.botToken,
      webhookUrl: account.webhookUrl,
      allowedUpdates: account.allowedUpdates,
    };
  },
  
  isConfigured: (account) => {
    return !!account.botToken;
  },
  
  isEnabled: (account, cfg) => {
    const id = account.id || "default";
    const accountConfig = cfg.channels?.telegram?.accounts?.[id];
    return accountConfig?.enabled !== false;
  },
  
  describeAccount: (account, cfg) => {
    return {
      accountId: account.id,
      enabled: isEnabled(account, cfg),
      configured: isConfigured(account),
      connected: false, // 需要运行时检查
      tokenSource: account.botToken ? "config" : undefined,
    };
  },
};
```

### 2. ChannelOutboundAdapter (出站适配器) - 推荐

处理消息发送到平台。

```typescript
export interface ChannelOutboundAdapter {
  /**
   * 交付模式
   * - direct: 直接发送到平台
   * - gateway: 通过 Gateway 中转
   * - hybrid: 混合模式
   */
  deliveryMode: "direct" | "gateway" | "hybrid";
  
  /**
   * 文本分块限制 (可选)
   */
  textChunkLimit?: number;
  
  /**
   * 发送文本消息 (可选)
   */
  sendText?: (
    ctx: ChannelOutboundContext
  ) => Promise<OutboundDeliveryResult>;
  
  /**
   * 发送媒体消息 (可选)
   */
  sendMedia?: (
    ctx: ChannelOutboundContext
  ) => Promise<OutboundDeliveryResult>;
  
  /**
   * 发送结构化消息 (可选)
   */
  sendFormattedText?: (
    ctx: ChannelOutboundFormattedContext
  ) => Promise<OutboundDeliveryResult[]>;
  
  /**
   * 发送投票 (可选)
   */
  sendPoll?: (
    ctx: ChannelPollContext
  ) => Promise<ChannelPollResult>;
}
```

**上下文类型**：

```typescript
export interface ChannelOutboundContext {
  /** 配置 */
  cfg: OpenClawConfig;
  
  /** 目标 */
  to: string;
  
  /** 消息文本 */
  text: string;
  
  /** 媒体 URL */
  mediaUrl?: string;
  
  /** 作为语音发送 */
  audioAsVoice?: boolean;
  
  /** 回复消息 ID */
  replyToId?: string | null;
  
  /** 话题/线程 ID */
  threadId?: string | number | null;
  
  /** 账号 ID */
  accountId?: string | null;
  
  /** 发送者身份 */
  identity?: OutboundIdentity;
  
  /** 静默发送 */
  silent?: boolean;
}
```

**实现示例**：

```typescript
const telegramOutboundAdapter: ChannelOutboundAdapter = {
  deliveryMode: "direct",
  textChunkLimit: 4096, // Telegram 消息长度限制
  
  sendText: async (ctx) => {
    const { cfg, to, text, accountId, replyToId } = ctx;
    const account = resolveTelegramAccount(cfg, accountId);
    
    try {
      const result = await sendTelegramMessage({
        botToken: account.botToken,
        chatId: to,
        text,
        replyToMessageId: replyToId,
      });
      
      return {
        ok: true,
        messageId: result.message_id.toString(),
        target: to,
      };
    } catch (error) {
      return {
        ok: false,
        error: error.message,
        target: to,
      };
    }
  },
  
  sendMedia: async (ctx) => {
    const { cfg, to, mediaUrl, text } = ctx;
    const account = resolveTelegramAccount(cfg, accountId);
    
    const result = await sendTelegramPhoto({
      botToken: account.botToken,
      chatId: to,
      photo: mediaUrl,
      caption: text,
    });
    
    return {
      ok: true,
      messageId: result.message_id.toString(),
      target: to,
    };
  },
};
```

### 3. ChannelStatusAdapter (状态适配器) - 推荐

提供账号状态和健康检查。

```typescript
export interface ChannelStatusAdapter<ResolvedAccount, Probe, Audit> {
  /**
   * 默认运行时状态 (可选)
   */
  defaultRuntime?: ChannelAccountSnapshot;
  
  /**
   * 探测账号连接状态 (推荐)
   */
  probeAccount?: (
    params: {
      account: ResolvedAccount;
      timeoutMs: number;
      cfg: OpenClawConfig;
    }
  ) => Promise<Probe>;
  
  /**
   * 审计账号 (可选)
   */
  auditAccount?: (
    params: {
      account: ResolvedAccount;
      timeoutMs: number;
      cfg: OpenClawConfig;
      probe?: Probe;
    }
  ) => Promise<Audit>;
  
  /**
   * 构建账号快照 (推荐)
   */
  buildAccountSnapshot?: (
    params: {
      account: ResolvedAccount;
      cfg: OpenClawConfig;
      runtime?: ChannelAccountSnapshot;
      probe?: Probe;
      audit?: Audit;
    }
  ) => ChannelAccountSnapshot | Promise<ChannelAccountSnapshot>;
}
```

### 4. ChannelSetupAdapter (设置适配器) - 可选

处理账号设置流程。

```typescript
export interface ChannelSetupAdapter {
  /**
   * 解析账号 ID (可选)
   */
  resolveAccountId?: (params: {
    cfg: OpenClawConfig;
    accountId?: string;
    input?: ChannelSetupInput;
  }) => string;
  
  /**
   * 应用账号配置 (必需)
   */
  applyAccountConfig: (params: {
    cfg: OpenClawConfig;
    accountId: string;
    input: ChannelSetupInput;
  }) => OpenClawConfig;
  
  /**
   * 应用账号名称 (可选)
   */
  applyAccountName?: (params: {
    cfg: OpenClawConfig;
    accountId: string;
    name?: string;
  }) => OpenClawConfig;
  
  /**
   * 验证输入 (可选)
   */
  validateInput?: (params: {
    cfg: OpenClawConfig;
    accountId: string;
    input: ChannelSetupInput;
  }) => string | null;
}
```

**ChannelSetupInput 类型**：

```typescript
export type ChannelSetupInput = {
  name?: string;
  token?: string;
  botToken?: string;
  appToken?: string;
  webhookUrl?: string;
  webhookPath?: string;
  httpUrl?: string;
  httpHost?: string;
  httpPort?: string;
  // ... 其他平台特定字段
};
```

### 5. ChannelSecurityAdapter (安全适配器) - 推荐

处理 DM/群组安全策略。

```typescript
export interface ChannelSecurityAdapter<ResolvedAccount> {
  /**
   * 解析 DM 安全策略 (推荐)
   */
  resolveDmPolicy?: (
    ctx: ChannelSecurityContext<ResolvedAccount>
  ) => ChannelSecurityDmPolicy | null;
  
  /**
   * 收集安全警告 (推荐)
   */
  collectWarnings?: (
    ctx: ChannelSecurityContext<ResolvedAccount>
  ) => Promise<string[]> | string[];
  
  /**
   * 收集审计发现 (可选)
   */
  collectAuditFindings?: (
    ctx: ChannelSecurityContext<ResolvedAccount> & {
      sourceConfig: OpenClawConfig;
      orderedAccountIds: string[];
      hasExplicitAccountPath: boolean;
    }
  ) => Promise<Array<{
    checkId: string;
    severity: "info" | "warn" | "critical";
    title: string;
    detail: string;
    remediation?: string;
  }>> | Array<{...}>;
}
```

### 6. ChannelMessageActionAdapter (消息动作适配器) - 可选

为 Agent 的 `message` 工具提供平台特定的动作。

```typescript
export interface ChannelMessageActionAdapter {
  /**
   * 描述消息工具 (必需)
   * 返回该 Channel 支持的动作和 schema
   */
  describeMessageTool: (
    params: ChannelMessageActionDiscoveryContext
  ) => ChannelMessageToolDiscovery | null | undefined;
  
  /**
   * 处理消息动作 (可选)
   */
  handleAction?: (
    ctx: ChannelMessageActionContext
  ) => Promise<AgentToolResult<unknown>>;
}
```

### 7. ChannelDirectoryAdapter (目录适配器) - 可选

提供联系人/群组目录功能。

```typescript
export interface ChannelDirectoryAdapter {
  /**
   * 获取自己信息 (可选)
   */
  self?: (
    params: ChannelDirectorySelfParams
  ) => Promise<ChannelDirectoryEntry | null>;
  
  /**
   * 列出用户 (可选)
   */
  listPeers?: (
    params: ChannelDirectoryListParams
  ) => Promise<ChannelDirectoryEntry[]>;
  
  /**
   * 列出群组 (可选)
   */
  listGroups?: (
    params: ChannelDirectoryListParams
  ) => Promise<ChannelDirectoryEntry[]>;
  
  /**
   * 列出群组成员 (可选)
   */
  listGroupMembers?: (
    params: ChannelDirectoryListGroupMembersParams
  ) => Promise<ChannelDirectoryEntry[]>;
}
```

### 8. ChannelThreadingAdapter (线程适配器) - 可选

处理话题/线程功能。

```typescript
export interface ChannelThreadingAdapter {
  /**
   * 解析回复模式 (可选)
   */
  resolveReplyToMode?: (params: {
    cfg: OpenClawConfig;
    accountId?: string | null;
    chatType?: string | null;
  }) => "off" | "first" | "all" | "batched";
  
  /**
   * 解析自动线程 ID (可选)
   */
  resolveAutoThreadId?: (params: {
    cfg: OpenClawConfig;
    accountId?: string | null;
    to: string;
    toolContext?: ChannelThreadingToolContext;
    replyToId?: string | null;
  }) => string | undefined;
  
  /**
   * 解析回复传输 (可选)
   */
  resolveReplyTransport?: (params: {
    cfg: OpenClawConfig;
    accountId?: string | null;
    threadId?: string | number | null;
    replyToId?: string | null;
  }) => ChannelReplyTransport | null;
}
```

---

## 消息流转

### Inbound (入站) 消息流

```
┌─────────────────────────────────────────────────────────────────┐
│                        外部平台                                 │
│  用户发送消息 → Telegram/Discord/Slack API                     │
└─────────────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Channel Plugin                               │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │              平台特定的消息处理                           │   │
│  │  • Webhook 接收                                          │   │
│  │  • 消息解析                                              │   │
│  │  • 提取元数据 (sender, chat, thread等)                  │   │
│  └─────────────────────────────────────────────────────────┘   │
│                          │                                     │
│                          ▼                                     │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │              标准化消息转换                               │   │
│  │  InboundEnvelope {                                      │   │
│  │    from: "user_id",                                     │   │
│  │    to: "bot_id",                                        │   │
│  │    text: "消息内容",                                    │   │
│  │    channel: "telegram",                                 │   │
│  │    accountId: "default",                               │   │
│  │    threadId?: "thread_id",                             │   │
│  │    replyToId?: "reply_id",                             │   │
│  │    attachments: [...],                                  │   │
│  │    metadata: {...}                                      │   │
│  │  }                                                      │   │
│  └─────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────────┐
│                      Gateway Router                             │
│  • 根据 binding 路由到正确的 Agent                             │
│  • 应用安全策略 (allowlist, mention gating)                   │
│  • 创建/恢复会话                                               │
└─────────────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────────┐
│                        Agent 处理                               │
│  • 执行推理                                                   │
│  • 生成响应                                                   │
└─────────────────────────────────────────────────────────────────┘
```

### Outbound (出站) 消息流

```
┌─────────────────────────────────────────────────────────────────┐
│                      Agent 响应                                 │
│  Agent 生成响应 → ReplyPayload                                  │
└─────────────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────────┐
│                      Gateway                                   │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │              格式化和策略应用                             │   │
│  │  • Markdown 渲染                                         │   │
│  │  • 文本分块 (chunking)                                  │   │
│  │  • 回复策略 (replyTo, threading)                        │   │
│  │  • 提及处理 (mentions)                                   │   │
│  └─────────────────────────────────────────────────────────┘   │
│                          │                                     │
│                          ▼                                     │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │              构建出站上下文                               │   │
│  │  ChannelOutboundContext {                               │   │
│  │    cfg, to, text, mediaUrl,                             │   │
│  │    replyToId, threadId, accountId,                      │   │
│  │    identity, silent, ...                                │   │
│  │  }                                                      │   │
│  └─────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Channel Plugin                               │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │              平台特定的发送逻辑                           │   │
│  │  • 调用平台 API                                          │   │
│  │  • 处理媒体上传                                          │   │
│  │  • 格式化消息 (buttons, cards等)                         │   │
│  │  • 错误处理和重试                                        │   │
│  └─────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────────┐
│                        外部平台                                 │
│  API 调用成功 → 消息发送给用户                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## 开发指南

### 最小实现模板

```typescript
import { defineBundledChannelEntry } from "openclaw/plugin-sdk/channel-entry-contract";
import type { ChannelPlugin } from "openclaw/plugin-sdk/channel-contract";

// 1. 定义账号配置类型
interface MyPlatformAccount {
  id: string;
  apiKey: string;
  webhookUrl?: string;
}

// 2. 实现 Channel Plugin
const myPlatformPlugin: ChannelPlugin<MyPlatformAccount> = {
  // ========== 基本信息 ==========
  id: "myplatform",
  meta: {
    id: "myplatform",
    label: "My Platform",
    selectionLabel: "My Platform (自定义平台)",
    docsPath: "/channels/myplatform",
    blurb: "自定义消息平台集成",
    order: 100,
  },
  
  capabilities: {
    chatTypes: ["direct", "group"],
    media: true,
    reactions: false,
    edit: false,
  },
  
  // ========== 配置适配器 (必需) ==========
  config: {
    listAccountIds: (cfg) => {
      const accounts = cfg.channels?.myplatform?.accounts;
      return accounts ? Object.keys(accounts) : [];
    },
    
    resolveAccount: (cfg, accountId) => {
      const id = accountId || "default";
      const account = cfg.channels?.myplatform?.accounts?.[id];
      if (!account) {
        throw new Error(`MyPlatform account "${id}" not found`);
      }
      return {
        id,
        apiKey: account.apiKey,
        webhookUrl: account.webhookUrl,
      };
    },
    
    isConfigured: (account) => !!account.apiKey,
    
    isEnabled: (account, cfg) => {
      const id = account.id || "default";
      const accountConfig = cfg.channels?.myplatform?.accounts?.[id];
      return accountConfig?.enabled !== false;
    },
  },
  
  // ========== 出站适配器 (推荐) ==========
  outbound: {
    deliveryMode: "direct",
    textChunkLimit: 2000,
    
    sendText: async (ctx) => {
      const { cfg, to, text, accountId } = ctx;
      const account = myPlatformPlugin.config.resolveAccount(cfg, accountId);
      
      // 调用平台 API 发送消息
      const result = await sendToMyPlatform({
        apiKey: account.apiKey,
        to,
        message: text,
      });
      
      return {
        ok: true,
        messageId: result.id,
        target: to,
      };
    },
  },
  
  // ========== 安全适配器 (推荐) ==========
  security: {
    resolveDmPolicy: (ctx) => {
      const policy = ctx.cfg.channels?.myplatform?.dmPolicy;
      const allowFrom = ctx.cfg.channels?.myplatform?.allowFrom;
      
      return {
        policy: policy || "allowlist",
        allowFrom: allowFrom || [],
        policyPath: "channels.myplatform.dmPolicy",
        allowFromPath: "channels.myplatform.allowFrom",
        approveHint: "使用 /pair 命令批准此 DM",
      };
    },
  },
};

// 3. 导出插件
export default defineBundledChannelEntry({
  id: "myplatform",
  name: "My Platform",
  description: "自定义平台 Channel 插件",
  importMetaUrl: import.meta.url,
  plugin: {
    specifier: "./channel-plugin-api.js",
    exportName: "myPlatformPlugin",
  },
  runtime: {
    specifier: "./runtime-api.js",
    exportName: "setMyPlatformRuntime",
  },
});
```

### 完整实现结构

```
my-channel/
├── package.json
├── openclaw.plugin.json          # 插件元数据
├── index.ts                      # 插件入口
├── channel.ts                    # Channel Plugin 定义
├── accounts.ts                   # 账号解析
├── send.ts                       # 发送逻辑
├── webhook.ts                    # Webhook 处理
├── monitor.ts                    # 消息监控
├── probe.ts                      # 状态探测
├── setup.ts                      # 设置流程
└── types.ts                      # 类型定义
```

### openclaw.plugin.json

```json
{
  "name": "@myorg/my-channel",
  "version": "1.0.0",
  "description": "My Platform Channel Plugin",
  "openclaw": {
    "extensions": ["./index.ts"],
    "channel": {
      "id": "myplatform",
      "label": "My Platform",
      "selectionLabel": "My Platform",
      "docsPath": "/channels/myplatform",
      "blurb": "自定义消息平台集成",
      "order": 100
    }
  }
}
```

---

## 配置规范

### 标准配置结构

```typescript
// OpenClaw 配置中的 Channel 部分
interface OpenClawConfig {
  channels: {
    [channelId: string]: {
      // 账号配置
      accounts?: {
        [accountId: string]: ChannelAccountConfig
      };
      
      // 全局配置
      enabled?: boolean;
      
      // DM 安全策略
      dmPolicy?: "allowlist" | "pairing" | "all";
      allowFrom?: Array<string | number>;
      
      // 群组安全策略
      groupPolicy?: "allowlist" | "all";
      groupAllowFrom?: Array<string | number>;
      groupRequireMention?: boolean;
      
      // 平台特定配置
      [key: string]: unknown;
    }
  };
}
```

### Telegram 配置示例

```json5
{
  channels: {
    telegram: {
      // 账号配置
      accounts: {
        default: {
          botToken: "123456:ABC-DEF...",
          webhookUrl: "https://your-domain.com/telegram/webhook",
          allowedUpdates: ["message", "callback_query"],
          enabled: true
        },
        work: {
          botToken: "789012:GHI-JKL...",
          enabled: true
        }
      },
      
      // DM 安全策略
      dmPolicy: "allowlist",
      allowFrom: ["+15551234567", "tg:user123"],
      
      // 群组配置
      groupPolicy: "allowlist",
      groupRequireMention: true,
      
      // 平台特定配置
      maxMessageLength: 4096,
      disableNotification: false,
      protectContent: false
    }
  }
}
```

### Discord 配置示例

```json5
{
  channels: {
    discord: {
      accounts: {
        default: {
          token: "Bot MTAw...",
          guilds: {
            "123456789012345678": {
              channels: {
                "222222222222222222": {
                  allow: true,
                  requireMention: false
                }
              }
            }
          }
        }
      },
      
      groupPolicy: "allowlist",
      groupRequireMention: true
    }
  }
}
```

---

## 实例分析

### Telegram Channel 实现要点

#### 1. 账号解析

```typescript
// extensions/telegram/src/accounts.ts

export interface ResolvedTelegramAccount {
  id: string;
  botToken: string;
  webhookUrl?: string;
  allowedUpdates?: string[];
}

export function resolveTelegramAccount(
  cfg: OpenClawConfig,
  accountId?: string | null
): ResolvedTelegramAccount {
  const id = accountId || "default";
  const account = cfg.channels?.telegram?.accounts?.[id];
  
  if (!account) {
    throw new Error(`Telegram account "${id}" not found`);
  }
  
  const botToken = account.botToken;
  if (!botToken) {
    throw new Error(`Telegram account "${id}" missing botToken`);
  }
  
  return {
    id,
    botToken,
    webhookUrl: account.webhookUrl,
    allowedUpdates: account.allowedUpdates,
  };
}
```

#### 2. 消息发送

```typescript
// extensions/telegram/src/send.ts

export async function sendMessageTelegram(
  target: string,
  text: string,
  options: TelegramSendOptions
): Promise<TelegramMessageResult> {
  const { botToken, replyToMessageId, parseMode } = options;
  
  const url = `https://api.telegram.org/bot${botToken}/sendMessage`;
  
  const payload = {
    chat_id: target,
    text,
    reply_to_message_id: replyToMessageId,
    parse_mode: parseMode || "Markdown",
  };
  
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  
  if (!response.ok) {
    throw new Error(`Telegram API error: ${response.statusText}`);
  }
  
  const result = await response.json();
  
  return {
    ok: true,
    messageId: result.message_id.toString(),
    timestamp: result.date,
  };
}
```

#### 3. Webhook 处理

```typescript
// extensions/telegram/src/bot-handlers.ts

export async function handleTelegramUpdate(
  update: TelegramUpdate,
  cfg: OpenClawConfig
): Promise<void> {
  // 1. 提取基本信息
  const message = update.message;
  if (!message) return;
  
  const chatId = message.chat.id.toString();
  const senderId = message.from.id.toString();
  const text = message.text || "";
  
  // 2. 构建 InboundEnvelope
  const envelope: InboundEnvelope = {
    from: senderId,
    to: chatId,
    text,
    channel: "telegram",
    accountId: "default", // 或从 webhook 路径获取
    timestamp: message.date * 1000,
    messageId: message.message_id.toString(),
    metadata: {
      chatType: message.chat.type,
      chatTitle: message.chat.title,
      username: message.from.username,
      // ... 其他元数据
    },
  };
  
  // 3. 发送到 Gateway 处理
  await processInboundEnvelope(envelope, cfg);
}
```

#### 4. 状态探测

```typescript
// extensions/telegram/src/probe.ts

export async function probeTelegram(
  account: ResolvedTelegramAccount,
  timeoutMs: number
): Promise<TelegramProbe> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  
  try {
    const url = `https://api.telegram.org/bot${account.botToken}/getMe`;
    const response = await fetch(url, {
      signal: controller.signal,
    });
    
    clearTimeout(timeout);
    
    if (!response.ok) {
      return {
        ok: false,
        error: `HTTP ${response.status}`,
      };
    }
    
    const bot = await response.json();
    
    return {
      ok: true,
      botId: bot.id.toString(),
      botUsername: bot.username,
      botName: bot.first_name,
    };
  } catch (error) {
    return {
      ok: false,
      error: error.message,
    };
  }
}
```

---

## 最佳实践

### 1. 错误处理

```typescript
// ✅ 好的做法
async function sendMessage(ctx: ChannelOutboundContext) {
  try {
    const result = await platformApi.send(ctx.to, ctx.text);
    return {
      ok: true,
      messageId: result.id,
      target: ctx.to,
    };
  } catch (error) {
    return {
      ok: false,
      error: formatErrorMessage(error),
      target: ctx.to,
    };
  }
}

// ❌ 不好的做法
async function sendMessage(ctx: ChannelOutboundContext) {
  // 没有错误处理，可能导致崩溃
  const result = await platformApi.send(ctx.to, ctx.text);
  return { ok: true, messageId: result.id };
}
```

### 2. 配置验证

```typescript
// ✅ 好的做法 - 在 resolveAccount 中验证
resolveAccount: (cfg, accountId) => {
  const account = cfg.channels?.myplatform?.accounts?.[accountId];
  if (!account) {
    throw new Error(`Account "${accountId}" not found`);
  }
  
  if (!account.apiKey) {
    throw new Error(`Account "${accountId}" missing apiKey`);
  }
  
  // 验证 API 格式
  if (!isValidApiKey(account.apiKey)) {
    throw new Error(`Account "${accountId}" has invalid apiKey`);
  }
  
  return {
    id: accountId,
    apiKey: account.apiKey,
  };
}
```

### 3. 日志记录

```typescript
// 使用 Gateway 提供的日志接口
async function startAccount(ctx: ChannelGatewayContext) {
  ctx.log?.info?.(`Starting account ${ctx.accountId}`);
  
  try {
    await connectToPlatform(ctx.account);
    ctx.log?.info?.(`Account ${ctx.accountId} connected`);
  } catch (error) {
    ctx.log?.error?.(`Failed to start account ${ctx.accountId}: ${error.message}`);
    throw;
  }
}
```

### 4. 媒体处理

```typescript
// ✅ 正确处理媒体 URL
sendMedia: async (ctx) => {
  const { cfg, mediaUrl, to, accountId } = ctx;
  
  // 1. 解析媒体 URL
  let mediaBuffer: Buffer;
  if (isLocalUrl(mediaUrl)) {
    // 本地文件 - 读取并上传
    mediaBuffer = await ctx.mediaReadFile?.(mediaUrl);
  } else {
    // 远程 URL - 直接传递 URL
    mediaBuffer = null;
  }
  
  // 2. 发送到平台
  const result = await platformApi.sendMedia({
    to,
    media: mediaBuffer ? mediaBuffer : mediaUrl,
    caption: ctx.text,
  });
  
  return {
    ok: true,
    messageId: result.id,
    target: to,
  };
}
```

### 5. 幂等性

```typescript
// ✅ 使用 idempotencyKey
async function sendMessage(ctx: ChannelOutboundContext) {
  const idempotencyKey = ctx.identity?.idempotencyKey;
  
  // 检查是否已发送
  if (idempotencyKey && wasAlreadySent(idempotencyKey)) {
    return {
      ok: true,
      skipped: true,
      reason: "already_sent",
    };
  }
  
  // 发送消息
  const result = await platformApi.send(ctx.to, ctx.text);
  
  // 记录已发送
  if (idempotencyKey) {
    markAsSent(idempotencyKey, result.id);
  }
  
  return {
    ok: true,
    messageId: result.id,
  };
}
```

### 6. 线程安全

```typescript
// ✅ 使用队列处理并发消息
import { keyedAsyncQueue } from "openclaw/plugin-sdk/keyed-async-queue";

const sendQueue = keyedAsyncQueue({
  concurrency: 5, // 每个目标最多 5 个并发发送
});

async function sendMessages(targets: string[], text: string) {
  const results = await Promise.all(
    targets.map(target =>
      sendQueue(target, () =>
        platformApi.send(target, text)
      )
    )
  );
  
  return results;
}
```

---

## 附录

### A. 完整适配器清单

| 适配器 | 用途 | 必需性 |
|--------|------|--------|
| `config` | 配置解析 | ✅ 必需 |
| `outbound` | 消息发送 | ⭐ 推荐 |
| `status` | 状态监控 | ⭐ 推荐 |
| `security` | 安全策略 | ⭐ 推荐 |
| `setup` | 设置流程 | 🔵 可选 |
| `gateway` | Gateway 集成 | 🔵 可选 |
| `auth` | 认证登录 | 🔵 可选 |
| `actions` | 消息动作 | 🔵 可选 |
| `directory` | 目录服务 | 🔵 可选 |
| `threading` | 线程支持 | 🔵 可选 |
| `messaging` | 消息路由 | 🔵 可选 |
| `groups` | 群组策略 | 🔵 可选 |
| `mentions` | 提及处理 | 🔵 可选 |
| `heartbeat` | 心跳检查 | 🔵 可选 |
| `lifecycle` | 生命周期 | 🔵 可选 |
| `secrets` | 密钥管理 | 🔵 可选 |
| `allowlist` | 允许列表 | 🔵 可选 |
| `doctor` | 诊断工具 | 🔵 可选 |
| `bindings` | 绑定支持 | 🔵 可选 |
| `conversationBindings` | 会话绑定 | 🔵 可选 |
| `streaming` | 流式控制 | 🔵 可选 |
| `agentPrompt` | Agent 提示 | 🔵 可选 |
| `resolver` | 目标解析 | 🔵 可选 |
| `approvalCapability` | 审批能力 | 🔵 可选 |
| `commands` | 命令处理 | 🔵 可选 |
| `elevated` | 特权操作 | 🔵 可选 |

### B. 相关文档

- **Channel 开发指南**: `docs/plugins/sdk-channel-plugins.md`
- **插件架构**: `docs/plugins/architecture.md`
- **SDK 概览**: `docs/plugins/sdk-overview.md`
- **频道路由**: `docs/channels/channel-routing.md`
- **安全策略**: `docs/gateway/security/index.md`

### C. 类型定义文件

- **核心类型**: `src/channels/plugins/types.core.ts`
- **适配器类型**: `src/channels/plugins/types.adapters.ts`
- **插件类型**: `src/channels/plugins/types.plugin.ts`
- **SDK 导出**: `src/plugin-sdk/channel-contract.ts`

### D. 实现参考

- **Telegram**: `extensions/telegram/`
- **Discord**: `src/discord/`
- **Slack**: `src/slack/`
- **WhatsApp**: `extensions/whatsapp/`

---

*最后更新：2025年*
*协议版本：Gateway Protocol v3*
