import type {
  ChannelAccountSnapshot,
  ChannelsStatusSnapshot,
  ConfigUiHints,
  FeishuStatus,
} from "../types.ts";

export type ChannelKey =
  | "feishu"
  | "telegram"
  | "discord"
  | "googlechat"
  | "slack"
  | "signal"
  | "imessage"
  | "nostr"
  | "whatsapp";

export type ChannelsProps = {
  connected: boolean;
  loading: boolean;
  snapshot: ChannelsStatusSnapshot | null;
  lastError: string | null;
  lastSuccessAt: number | null;
  configSchema: unknown;
  configSchemaLoading: boolean;
  configForm: Record<string, unknown> | null;
  configUiHints: ConfigUiHints;
  configSaving: boolean;
  configFormDirty: boolean;
  onRefresh: (probe: boolean) => void;
  onConfigFormChange: (path: Array<string | number>, value: unknown) => void;
  onConfigPatch: (path: Array<string | number>, value: unknown) => void;
  onConfigSave: () => void;
  onConfigReload: () => void;
  onFeishuSaveConfig?: () => void;
  // WhatsApp props
  whatsappMessage?: string | null;
  whatsappQrDataUrl?: string | null;
  whatsappBusy?: boolean;
  onWhatsAppStart?: (force: boolean) => void;
  onWhatsAppWait?: () => void;
  onWhatsAppLogout?: () => void;
};

export type ChannelsChannelData = {
  feishu?: FeishuStatus | null;
  channelAccounts?: Record<string, ChannelAccountSnapshot[]> | null;
};
