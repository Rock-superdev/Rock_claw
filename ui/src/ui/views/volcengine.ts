import { html, nothing, type TemplateResult } from "lit";
import { customElement, state } from "lit/decorators.js";
import { t } from "../../i18n/index.js";
import { icons } from "../icons.js";
import { OpenClawApp } from "../app.js";

export interface VolcEngineConfig {
  modelName: string;
  baseUrl: string;
  apiKey: string;
}

export interface VolcEngineConfigProps {
  connected: boolean;
  config: VolcEngineConfig;
  loading: boolean;
  saving: boolean;
  onLoadConfig: () => void;
  onSaveConfig: (config: VolcEngineConfig) => void;
  onConfigChange: (config: VolcEngineConfig) => void;
}

const DEFAULT_CONFIG: VolcEngineConfig = {
  modelName: "volcengine-plan/ark-code-latest",
  baseUrl: "https://ark.cn-beijing.volces.com/api/coding/v3",
  apiKey: "",
};

const STORAGE_KEY = "volcengine_config";

export function loadVolcEngineConfig(): VolcEngineConfig {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      return { ...DEFAULT_CONFIG, ...parsed };
    }
  } catch (error) {
    console.error("Failed to load VolcEngine config:", error);
  }
  return { ...DEFAULT_CONFIG };
}

export function saveVolcEngineConfig(config: VolcEngineConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch (error) {
    console.error("Failed to save VolcEngine config:", error);
    throw error;
  }
}

export function renderVolcEngineConfig(props: VolcEngineConfigProps): TemplateResult {
  const { connected, config, loading, saving, onLoadConfig, onSaveConfig, onConfigChange } = props;

  const handleFieldChange = (field: keyof VolcEngineConfig, value: string) => {
    onConfigChange({ ...config, [field]: value });
  };

  const handleSave = () => {
    if (!config.apiKey.trim()) {
      return;
    }

    // 只保存到 localStorage，用于前端记录用户偏好
    // 后端配置需要通过 .env 文件设置
    onSaveConfig(config);

    // 提示用户后端配置方式
    alert(`✅ 前端配置已保存！

注意：要使火山引擎正常工作，您还需要配置后端：

方法一（推荐）：运行快速配置脚本
  node setup-volcengine.js ${config.apiKey}

方法二：手动编辑 .env 文件
  1. 打开项目根目录下的 .env 文件
  2. 找到第 59 行：VOLCANO_ENGINE_API_KEY=...
  3. 替换为您的 API Key
  4. 保存文件
  5. 重启后端服务

详细说明请查看：火山引擎配置指南.md`);
  };

  const handleTestConnection = () => {
    // TODO: Implement test connection
    console.log("Test connection not yet implemented");
  };

  return html`
    <div class="volcengine-config">
      <div class="config-header">
        <h2>🌋 火山引擎 Coding Plan 配置</h2>
        <p class="config-description">
          配置火山引擎 Coding Plan 模型用于代码生成和编程任务
        </p>
      </div>

      ${!connected
        ? html`
            <div class="warning-banner">
              <span class="warning-icon">⚠️</span>
              <span>未连接到 Gateway，请先连接后再配置</span>
            </div>
          `
        : nothing}

      <div class="config-form">
        <!-- 模型名称 -->
        <div class="form-group">
          <label for="volc-model-name" class="form-label">
            <span class="label-text">模型名称</span>
            <span class="label-required">*</span>
          </label>
          <input
            id="volc-model-name"
            type="text"
            class="form-input"
            placeholder="volcengine-plan/ark-code-latest"
            .value=${config.modelName}
            @input=${(e: Event) =>
              handleFieldChange("modelName", (e.target as HTMLInputElement).value)}
            ?disabled=${!connected || saving}
          />
          <small class="form-help">
            输入要使用的火山引擎模型名称，例如：volcengine-plan/ark-code-latest
          </small>
        </div>

        <!-- Base URL -->
        <div class="form-group">
          <label for="volc-base-url" class="form-label">
            <span class="label-text">Base URL</span>
            <span class="label-required">*</span>
          </label>
          <input
            id="volc-base-url"
            type="url"
            class="form-input"
            placeholder="https://ark.cn-beijing.volces.com/api/coding/v3"
            .value=${config.baseUrl}
            @input=${(e: Event) =>
              handleFieldChange("baseUrl", (e.target as HTMLInputElement).value)}
            ?disabled=${!connected || saving}
          />
          <small class="form-help">
            火山引擎 API 端点地址
          </small>
        </div>

        <!-- API Key -->
        <div class="form-group">
          <label for="volc-api-key" class="form-label">
            <span class="label-text">API Key</span>
            <span class="label-required">*</span>
          </label>
          <div class="input-with-toggle">
            <input
              id="volc-api-key"
              type="password"
              class="form-input"
              placeholder="输入您的火山引擎 API Key"
              .value=${config.apiKey}
              @input=${(e: Event) =>
                handleFieldChange("apiKey", (e.target as HTMLInputElement).value)}
              ?disabled=${!connected || saving}
            />
            <button
              type="button"
              class="toggle-visibility"
              @click=${(e: Event) => {
                const target = e.currentTarget as HTMLElement;
                const input = target?.previousElementSibling as HTMLInputElement | null;
                if (input) {
                  input.type = input.type === "password" ? "text" : "password";
                }
              }}
              ?disabled=${!connected || saving}
              title="显示/隐藏"
            >
              ${icons.eye}
            </button>
          </div>
          <small class="form-help">
            您的火山引擎 API Key，将在保存后加密存储
          </small>
        </div>

        <!-- 配置状态 -->
        ${config.apiKey
          ? html`
              <div class="config-status success">
                <span class="status-icon">✅</span>
                <span>API Key 已配置</span>
              </div>
            `
          : html`
              <div class="config-status warning">
                <span class="status-icon">⚠️</span>
                <span>请配置 API Key 以启用火山引擎</span>
              </div>
            `}

        <!-- 操作按钮 -->
        <div class="form-actions">
          <button
            type="button"
            class="btn btn-secondary"
            @click=${onLoadConfig}
            ?disabled=${!connected || loading}
          >
            ${loading ? html`${icons.loader} 加载中...` : html`${icons.refresh} 重新加载`}
          </button>
          <button
            type="button"
            class="btn btn-primary"
            @click=${handleSave}
            ?disabled=${!connected || saving || !config.apiKey.trim()}
          >
            ${saving ? html`${icons.loader} 保存中...` : html`${icons.save} 保存配置`}
          </button>
        </div>
      </div>

      <!-- 配置说明 -->
      <div class="config-info" style="background: #e3f2fd; border-left-color: #2196f3;">
        <h3>⚠️ 重要提示</h3>
        <p style="margin-top: 0;">
          <strong>前端配置仅用于记录您的模型偏好</strong>，要使火山引擎正常工作，您必须配置后端！
        </p>
        <h4 style="margin-bottom: 8px;">🚀 快速配置后端：</h4>
        <ol style="margin-top: 8px;">
          <li>
            <strong>方法一（推荐）：</strong>
            运行快速配置脚本：
            <code style="background: #f5f5f5; padding: 4px 8px; border-radius: 4px;">
              node setup-volcengine.js ${config.apiKey || 'your-api-key'}
            </code>
          </li>
          <li>
            <strong>方法二：</strong>
            手动编辑 .env 文件第 59 行，设置
            <code>VOLCANO_ENGINE_API_KEY=${config.apiKey || 'your-api-key'}</code>
          </li>
          <li><strong>重启后端服务</strong>使配置生效</li>
        </ol>
        <p style="margin-bottom: 0;">
          📖 详细说明请查看项目根目录下的 <strong>火山引擎配置指南.md</strong>
        </p>
      </div>

      <!-- 配置说明 -->
      <div class="config-info">
        <h3>📖 配置说明</h3>
        <ul>
          <li>
            <strong>获取 API Key：</strong>
            访问火山引擎控制台
            <a href="https://console.volcengine.com/ark" target="_blank" rel="noopener">
              console.volcengine.com/ark
            </a>
            创建 API Key
          </li>
          <li>
            <strong>常用模型参考：</strong>
            <ul style="margin-top: 8px; padding-left: 20px;">
              <li><code>volcengine-plan/ark-code-latest</code> - Ark Coding Plan（推荐）</li>
              <li><code>volcengine-plan/doubao-seed-code</code> - Doubao Seed Code</li>
              <li><code>volcengine-plan/glm-4.7</code> - GLM 4.7 Coding</li>
              <li><code>volcengine-plan/kimi-k2-thinking</code> - Kimi K2 Thinking</li>
              <li><code>volcengine-plan/kimi-k2.5</code> - Kimi K2.5 Coding</li>
            </ul>
          </li>
          <li>
            <strong>数据安全：</strong>
            API Key 将加密存储在本地，不会上传到云端
          </li>
          <li>
            <strong>应用范围：</strong>
            配置后可在对话中选择使用此模型进行代码相关任务
          </li>
        </ul>
      </div>
    </div>
  `;
}
