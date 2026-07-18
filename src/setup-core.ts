import type { OpenClawConfig } from "openclaw/plugin-sdk/config-types";
import { resolveZulipAccount, type ResolvedZulipAccount } from "./zulip/accounts.js";
import { normalizeZulipBaseUrl } from "./zulip/client.js";

const channel = "zulip" as const;
const DEFAULT_ACCOUNT_ID = "default";

type ChannelSetupInput = Record<string, string | undefined>;
type ChannelSetupAdapter = {
  resolveAccountId?: (params: { accountId?: string }) => string;
  applyAccountName?: (params: {
    cfg: OpenClawConfig;
    accountId: string;
    name?: string;
  }) => OpenClawConfig;
  validateInput?: (params: {
    cfg: OpenClawConfig;
    accountId: string;
    input: ChannelSetupInput;
  }) => string | null;
  applyAccountConfig: (params: {
    cfg: OpenClawConfig;
    accountId: string;
    input: ChannelSetupInput;
  }) => OpenClawConfig;
};

function normalizeAccountId(accountId?: string): string {
  const trimmed = accountId?.trim();
  return trimmed || DEFAULT_ACCOUNT_ID;
}

function patchZulipAccountConfig(params: {
  cfg: OpenClawConfig;
  accountId: string;
  patch: Record<string, unknown>;
  name?: string;
}) {
  const cfg = params.cfg as OpenClawConfig & { channels?: Record<string, any> };
  const channels = { ...(cfg.channels ?? {}) };
  const currentZulip = { ...(channels[channel] ?? {}) };
  const accountId = normalizeAccountId(params.accountId);

  if (accountId === DEFAULT_ACCOUNT_ID && !currentZulip.accounts?.[accountId]) {
    channels[channel] = {
      ...currentZulip,
      ...(params.name ? { name: params.name } : {}),
      ...params.patch,
      enabled: true,
    };
    return { ...cfg, channels };
  }

  const accounts = { ...(currentZulip.accounts ?? {}) };
  accounts[accountId] = {
    ...(accounts[accountId] ?? {}),
    ...(params.name ? { name: params.name } : {}),
    ...params.patch,
    enabled: true,
  };
  channels[channel] = {
    ...currentZulip,
    accounts,
    enabled: true,
  };
  return { ...cfg, channels };
}

export function isZulipConfigured(account: ResolvedZulipAccount): boolean {
  return Boolean(account.apiKey?.trim() && account.email?.trim() && account.baseUrl?.trim());
}

export function resolveZulipAccountWithSecrets(cfg: OpenClawConfig, accountId: string) {
  return resolveZulipAccount({ cfg, accountId });
}

export const zulipSetupAdapter: ChannelSetupAdapter = {
  resolveAccountId: ({ accountId }) => normalizeAccountId(accountId),
  applyAccountName: ({ cfg, accountId, name }) =>
    patchZulipAccountConfig({ cfg, accountId, name, patch: {} }),
  validateInput: ({ accountId, input }) => {
    if (input.useEnv && normalizeAccountId(accountId) !== DEFAULT_ACCOUNT_ID) {
      return "ZULIP_API_KEY/ZULIP_EMAIL/ZULIP_URL can only be used for the default account.";
    }
    const baseUrl = normalizeZulipBaseUrl(input.httpUrl);
    if (input.httpUrl && !baseUrl) {
      return "Zulip site URL must include protocol and host (for example: https://chat.example.com).";
    }
    return null;
  },
  applyAccountConfig: ({ cfg, accountId, input }) => {
    const apiKey = input.apiKey ?? input.token ?? input.botToken;
    const email = (input.email ?? input.tokenFile)?.trim();
    const baseUrl = normalizeZulipBaseUrl(input.httpUrl);
    const dmPolicy = input.dmPolicy ?? "pairing";
    const streaming = input.streaming !== "false";
    return patchZulipAccountConfig({
      cfg,
      accountId,
      name: input.name,
      patch: {
        enabled: true,
        dmPolicy,
        streaming,
        ...(input.useEnv
          ? {}
          : {
              ...(apiKey ? { apiKey } : {}),
              ...(email ? { email } : {}),
              ...(baseUrl ? { url: baseUrl, site: baseUrl } : {}),
            }),
      },
    });
  },
};
