/**
 * 飞书 Channel 配置 UI 组件
 *
 * 用于在线配置飞书机器人连接参数
 */

import { html, nothing } from "lit";
import { t } from "../../i18n/index.ts";
import { formatRelativeTimestamp } from "../format.ts";
import type {
  ChannelAccountSnapshot,
  FeishuStatus,
} from "../types.ts";
import type { ChannelsProps } from "./channels.types.ts";
import {
  renderChannelConfigSection,
} from "./channels.config.ts";
import {
  formatNullableBoolean,
  renderSingleAccountChannelCard,
  resolveChannelConfigured,
} from "./channels.shared.ts";

/**
 * 渲染飞书 Channel 卡片
 */
export function renderFeishuCard(params: {
  props: ChannelsProps;
  feishu?: FeishuStatus;
  accountCountLabel: unknown;
}) {
  const { props, feishu, accountCountLabel } = params;
  const configured = resolveChannelConfigured("feishu", props);
  const accounts = props.snapshot?.channelAccounts?.feishu ?? [];
  const primaryAccount = accounts[0];

  return renderSingleAccountChannelCard({
    title: "飞书 (Feishu/Lark)",
    subtitle: "配置飞书企业自建应用，支持私聊和群组消息。",
    accountCountLabel,
    statusRows: [
      { label: t("common.configured"), value: formatNullableBoolean(configured) },
      { label: "应用状态", value: feishu?.application ? "已配置" : "未配置" },
      { label: t("common.connected"), value: feishu?.connected ? t("common.yes") : t("common.no") },
      {
        label: t("common.lastConnect"),
        value: feishu?.lastConnectedAt
          ? formatRelativeTimestamp(feishu.lastConnectedAt)
          : t("common.na"),
      },
    ],
    lastError: feishu?.lastError,
    extraContent: html`
      ${renderFeishuConfigForm(props, primaryAccount)}
    `,
    configSection: renderChannelConfigSection({ channelId: "feishu", props }),
    footer: html`
      <div class="row" style="margin-top: 14px; flex-wrap: wrap; gap: 8px;">
        <button
          class="btn primary"
          ?disabled=${props.configSaving}
          @click=${() => props.onFeishuSaveConfig?.()}
        >
          ${props.configSaving ? "保存中..." : "保存配置"}
        </button>
        <button class="btn" @click=${() => props.onRefresh?.(true)}>
          ${t("common.refresh")}
        </button>
        <button
          class="btn"
          @click=${() => window.open("https://open.feishu.cn/app", "_blank")}
        >
          飞书开放平台
        </button>
      </div>
    `,
  });
}

/**
 * 渲染飞书配置表单
 */
function renderFeishuConfigForm(
  props: ChannelsProps,
  account: ChannelAccountSnapshot | undefined,
) {
  const configForm = props.configForm as Record<string, unknown> | null;
  const feishuConfig = (configForm?.channels as Record<string, unknown> | null)?.feishu as
    | Record<string, unknown>
    | null
    | undefined;

  if (!feishuConfig) {
    return html`<div class="callout info">加载配置中...</div>`;
  }

  const connectionMode = (feishuConfig.connectionMode as string) ?? "websocket";
  const isWebhook = connectionMode === "webhook";

  return html`
    <div class="feishu-config-form" style="margin-top: 16px;">
      <div class="card-sub" style="margin-bottom: 12px;">
        请在飞书开放平台创建企业自建应用，并填写以下信息：
      </div>

      <!-- 基本配置 -->
      <div class="form-group" style="margin-bottom: 16px;">
        <label class="form-label">
          应用 ID (App ID)
          <span class="required">*</span>
        </label>
        <input
          type="text"
          class="input"
          placeholder="cli_xxxxxxxxxxxxx"
          .value=${(feishuConfig.appId as string) ?? ""}
          @input=${(e: InputEvent) => {
            const target = e.target as HTMLInputElement;
            props.onConfigFormChange?.(["channels", "feishu", "appId"], target.value);
          }}
        />
        <div class="form-help">
          飞书应用的唯一标识，格式为 cli_ 开头的字符串
        </div>
      </div>

      <div class="form-group" style="margin-bottom: 16px;">
        <label class="form-label">
          应用密钥 (App Secret)
          <span class="required">*</span>
        </label>
        <input
          type="password"
          class="input"
          placeholder="••••••••••••••••"
          .value=${(feishuConfig.appSecret as string) ?? ""}
          @input=${(e: InputEvent) => {
            const target = e.target as HTMLInputElement;
            props.onConfigFormChange?.(["channels", "feishu", "appSecret"], target.value);
          }}
        />
        <div class="form-help">
          飞书应用的应用密钥，可在开放平台查看
        </div>
      </div>

      <!-- 连接模式 -->
      <div class="form-group" style="margin-bottom: 16px;">
        <label class="form-label">连接模式</label>
        <select
          class="select"
          .value=${connectionMode}
          @change=${(e: Event) => {
            const target = e.target as HTMLSelectElement;
            props.onConfigFormChange?.(["channels", "feishu", "connectionMode"], target.value);
          }}
        >
          <option value="websocket">WebSocket (推荐)</option>
          <option value="webhook">Webhook</option>
        </select>
        <div class="form-help">
          WebSocket 模式无需公网地址，Webhook 模式需要配置公网地址
        </div>
      </div>

      <!-- 域名选择 -->
      <div class="form-group" style="margin-bottom: 16px;">
        <label class="form-label">服务域名</label>
        <select
          class="select"
          .value=${(feishuConfig.domain as string) ?? "feishu"}
          @change=${(e: Event) => {
            const target = e.target as HTMLSelectElement;
            props.onConfigFormChange?.(["channels", "feishu", "domain"], target.value);
          }}
        >
          <option value="feishu">飞书 (feishu.cn)</option>
          <option value="lark">Lark (larksuite.com)</option>
        </select>
        <div class="form-help">
          根据您的飞书账号类型选择对应的服务域名
        </div>
      </div>

      <!-- Webhook 配置 (仅在 Webhook 模式下显示) -->
      ${isWebhook
        ? html`
            <div class="callout warning" style="margin-bottom: 16px;">
              Webhook 模式需要以下额外配置：
            </div>

            <div class="form-group" style="margin-bottom: 16px;">
              <label class="form-label">
                加密 Key (Encrypt Key)
                <span class="required">*</span>
              </label>
              <input
                type="password"
                class="input"
                placeholder="••••••••••••••••"
                .value=${(feishuConfig.encryptKey as string) ?? ""}
                @input=${(e: InputEvent) => {
                  const target = e.target as HTMLInputElement;
                  props.onConfigFormChange?.(
                    ["channels", "feishu", "encryptKey"],
                    target.value,
                  );
                }}
              />
              <div class="form-help">
                用于验证 Webhook 请求的签名，在飞书开放平台事件订阅中获取
              </div>
            </div>

            <div class="form-group" style="margin-bottom: 16px;">
              <label class="form-label">
                验证令牌 (Verification Token)
                <span class="required">*</span>
              </label>
              <input
                type="password"
                class="input"
                placeholder="••••••••••••••••"
                .value=${(feishuConfig.verificationToken as string) ?? ""}
                @input=${(e: InputEvent) => {
                  const target = e.target as HTMLInputElement;
                  props.onConfigFormChange?.(
                    ["channels", "feishu", "verificationToken"],
                    target.value,
                  );
                }}
              />
              <div class="form-help">
                用于额外验证 Webhook 请求，在飞书开放平台事件订阅中获取
              </div>
            </div>

            <div class="form-group" style="margin-bottom: 16px;">
              <label class="form-label">Webhook 路径</label>
              <input
                type="text"
                class="input"
                placeholder="/feishu/events"
                .value=${(feishuConfig.webhookPath as string) ?? "/feishu/events"}
                @input=${(e: InputEvent) => {
                  const target = e.target as HTMLInputElement;
                  props.onConfigFormChange?.(
                    ["channels", "feishu", "webhookPath"],
                    target.value,
                  );
                }}
              />
              <div class="form-help">
                接收飞书事件的 Webhook 路径，完整地址为：
                https://your-domain.com${feishuConfig.webhookPath ?? "/feishu/events"}
              </div>
            </div>
          `
        : html`
            <div class="callout info" style="margin-bottom: 16px;">
              WebSocket 模式会自动连接飞书服务器，无需配置 Webhook
            </div>
          `}

      <!-- DM 策略 -->
      <div class="form-group" style="margin-bottom: 16px;">
        <label class="form-label">私聊安全策略</label>
        <select
          class="select"
          .value=${(feishuConfig.dmPolicy as string) ?? "pairing"}
          @change=${(e: Event) => {
            const target = e.target as HTMLSelectElement;
            props.onConfigFormChange?.(["channels", "feishu", "dmPolicy"], target.value);
          }}
        >
          <option value="pairing">配对模式 (推荐)</option>
          <option value="allowlist">白名单模式</option>
          <option value="open">开放模式</option>
        </select>
        <div class="form-help">
          控制谁可以给机器人发送私聊消息
        </div>
      </div>

      <!-- 群组策略 -->
      <div class="form-group" style="margin-bottom: 16px;">
        <label class="form-label">群组安全策略</label>
        <select
          class="select"
          .value=${(feishuConfig.groupPolicy as string) ?? "allowlist"}
          @change=${(e: Event) => {
            const target = e.target as HTMLSelectElement;
            props.onConfigFormChange?.(["channels", "feishu", "groupPolicy"], target.value);
          }}
        >
          <option value="allowlist">白名单模式 (推荐)</option>
          <option value="open">开放模式</option>
          <option value="disabled">禁用群组</option>
        </select>
        <div class="form-help">
          控制机器人响应哪些群组的消息
        </div>
      </div>

      <!-- 需要 @ 机器人 -->
      <div class="form-group" style="margin-bottom: 16px;">
        <label class="form-label" style="display: flex; align-items: center; gap: 8px;">
          <input
            type="checkbox"
            .checked=${(feishuConfig.requireMention as boolean) ?? true}
            @change=${(e: Event) => {
              const target = e.target as HTMLInputElement;
              props.onConfigFormChange?.(
                ["channels", "feishu", "requireMention"],
                target.checked,
              );
            }}
          />
          <span>群组中需要 @ 机器人</span>
        </label>
        <div class="form-help">
          启用后，群组中必须 @ 机器人才会响应消息
        </div>
      </div>

      <!-- 配置说明 -->
      <div class="callout info" style="margin-top: 16px;">
        <div style="font-weight: 600; margin-bottom: 8px;">配置步骤：</div>
        <ol style="margin: 0; padding-left: 20px; line-height: 1.6;">
          <li>访问 <a href="https://open.feishu.cn/app" target="_blank">飞书开放平台</a></li>
          <li>创建企业自建应用</li>
          <li>在"凭证与基础信息"页面复制 App ID 和 App Secret</li>
          <li>在"事件订阅"页面配置事件（Webhook 模式）或开启 WebSocket</li>
          <li>
            在"权限管理"页面开启以下权限：
            <ul style="margin: 4px 0; padding-left: 20px;">
              <li>im:message (发送和接收消息)</li>
              <li>im:chat (获取群组信息)</li>
              <li>im:resource (上传下载媒体)</li>
              <li>contact:user.base:readonly (读取用户信息)</li>
            </ul>
          </li>
          <li>填写上方配置并点击"保存配置"</li>
          <li>重启 Gateway 服务使配置生效</li>
        </ol>
      </div>
    </div>
  `;
}
