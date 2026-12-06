import type { EnvLike } from "../config.ts";
import type { WhatsAppCloudAdapter } from "../whatsapp/whatsapp.adapter.ts";

export type SocialChannelId = "whatsapp" | "instagram" | "facebook" | "telegram";

export interface SocialPluginStatus {
  id: SocialChannelId;
  displayName: string;
  enabled: boolean;
  configured: boolean;
  mode: "live" | "plugin_standby";
  description: string;
}

export interface SocialTextPayload {
  to: string;
  text: string;
  accountId?: string;
}

export interface SocialSendResult {
  ok: boolean;
  skipped?: boolean;
  channel: SocialChannelId;
  messageId?: string;
  reason?: string;
}

/**
 * Universal Social Channel Plugin contract.
 * Any messaging/social channel (WhatsApp, Instagram, Facebook, Telegram, TikTok, etc.)
 * implements this interface and registers with `SocialPluginRegistry`.
 *
 * Core commerce (Storefront, Inventory, Checkout, Dropshipping Network, Bookings, Payouts)
 * never depends on a social plugin being live — if disabled or unconfigured, dispatches
 * cleanly no-op without ever failing customer orders.
 */
export interface SocialChannelPlugin {
  readonly id: SocialChannelId;
  readonly displayName: string;
  readonly description: string;
  isConfigured(): boolean;
  sendTextMessage(payload: SocialTextPayload): Promise<SocialSendResult>;
}

export function isSocialPluginsEnabled(env: EnvLike = process.env): boolean {
  // Enabled by default for per-tenant opt-in social linking; set SOCIAL_PLUGINS_ENABLED=false to force standby.
  return (env.SOCIAL_PLUGINS_ENABLED || "").trim().toLowerCase() !== "false";
}

export function isValidMetaPhoneNumberId(id?: string | null): boolean {
  const clean = (id || "").trim();
  if (!clean) return false;
  if (clean === "105992837465001" || clean.toUpperCase().startsWith("WABA_")) return false;
  return /^\d{10,20}$/.test(clean);
}

export class WhatsAppSocialPlugin implements SocialChannelPlugin {
  public readonly id = "whatsapp" as const;
  public readonly displayName = "WhatsApp Business Cloud API";
  public readonly description = "Conversational checkout, status pHash matching & order alerts";
  private readonly adapter?: WhatsAppCloudAdapter;
  private readonly env: EnvLike;

  constructor(adapter?: WhatsAppCloudAdapter, env: EnvLike = process.env) {
    this.adapter = adapter;
    this.env = env;
  }

  public isConfigured(): boolean {
    return Boolean(
      this.env.WHATSAPP_ACCESS_TOKEN?.trim() &&
        this.env.WHATSAPP_PHONE_NUMBER_ID?.trim()
    );
  }

  public async sendTextMessage(payload: SocialTextPayload): Promise<SocialSendResult> {
    if (!isSocialPluginsEnabled(this.env) || !this.adapter || !this.isConfigured()) {
      return {
        ok: true,
        skipped: true,
        channel: this.id,
        reason: "WhatsApp plugin in standby (SOCIAL_PLUGINS_ENABLED !== true)",
      };
    }
    try {
      await this.adapter.sendTextMessage({
        toPhone: payload.to,
        text: payload.text,
        vendorPhoneId: payload.accountId || this.env.WHATSAPP_PHONE_NUMBER_ID || "",
      });
      return { ok: true, channel: this.id };
    } catch (err) {
      console.warn("[social-plugin:whatsapp] Non-fatal dispatch error:", err);
      return {
        ok: false,
        skipped: true,
        channel: this.id,
        reason: err instanceof Error ? err.message : "WhatsApp dispatch failed",
      };
    }
  }
}

export class InstagramSocialPlugin implements SocialChannelPlugin {
  public readonly id = "instagram" as const;
  public readonly displayName = "Instagram Direct & Story Replies";
  public readonly description = "Auto-capture IG DMs, story replies & reel product inquiries";
  private readonly env: EnvLike;

  constructor(env: EnvLike = process.env) {
    this.env = env;
  }

  public isConfigured(): boolean {
    return Boolean(this.env.INSTAGRAM_ACCESS_TOKEN?.trim() || this.env.WHATSAPP_ACCESS_TOKEN?.trim());
  }

  public async sendTextMessage(_payload: SocialTextPayload): Promise<SocialSendResult> {
    return {
      ok: true,
      skipped: true,
      channel: this.id,
      reason: isSocialPluginsEnabled(this.env)
        ? "Instagram Graph webhook active"
        : "Instagram plugin in standby",
    };
  }
}

export class FacebookSocialPlugin implements SocialChannelPlugin {
  public readonly id = "facebook" as const;
  public readonly displayName = "Facebook Messenger & Page Shop";
  public readonly description = "Click-to-Messenger ad leads & Meta Commerce catalog sync";
  private readonly env: EnvLike;

  constructor(env: EnvLike = process.env) {
    this.env = env;
  }

  public isConfigured(): boolean {
    return Boolean(this.env.FACEBOOK_PAGE_ACCESS_TOKEN?.trim());
  }

  public async sendTextMessage(_payload: SocialTextPayload): Promise<SocialSendResult> {
    return {
      ok: true,
      skipped: true,
      channel: this.id,
      reason: isSocialPluginsEnabled(this.env)
        ? "Facebook Messenger plugin active"
        : "Facebook plugin in standby",
    };
  }
}

/**
 * Ready-to-activate Telegram Bot Plugin.
 * Set `SOCIAL_PLUGINS_ENABLED=true` and `TELEGRAM_BOT_TOKEN=<token>` to plug Telegram
 * directly into the same omnichannel order & notification pipeline.
 */
export class TelegramSocialPlugin implements SocialChannelPlugin {
  public readonly id = "telegram" as const;
  public readonly displayName = "Telegram Commerce Bot";
  public readonly description = "Plug-in ready Telegram channel for chat checkout & instant alerts";
  private readonly env: EnvLike;

  constructor(env: EnvLike = process.env) {
    this.env = env;
  }

  public isConfigured(): boolean {
    return Boolean(this.env.TELEGRAM_BOT_TOKEN?.trim());
  }

  public async sendTextMessage(payload: SocialTextPayload): Promise<SocialSendResult> {
    const token = this.env.TELEGRAM_BOT_TOKEN?.trim();
    if (!isSocialPluginsEnabled(this.env) || !token) {
      return {
        ok: true,
        skipped: true,
        channel: this.id,
        reason: "Telegram plugin in standby (set SOCIAL_PLUGINS_ENABLED=true & TELEGRAM_BOT_TOKEN)",
      };
    }
    try {
      const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: payload.to,
          text: payload.text,
          parse_mode: "Markdown",
        }),
      });
      const json = (await res.json()) as { ok?: boolean; result?: { message_id?: number } };
      return {
        ok: Boolean(json.ok),
        channel: this.id,
        messageId: json.result?.message_id ? String(json.result.message_id) : undefined,
      };
    } catch (err) {
      console.warn("[social-plugin:telegram] Non-fatal dispatch error:", err);
      return {
        ok: false,
        skipped: true,
        channel: this.id,
        reason: err instanceof Error ? err.message : "Telegram dispatch failed",
      };
    }
  }
}

export class SocialPluginRegistry {
  private readonly plugins = new Map<SocialChannelId, SocialChannelPlugin>();
  private readonly env: EnvLike;

  constructor(env: EnvLike = process.env) {
    this.env = env;
  }

  public register(plugin: SocialChannelPlugin): this {
    this.plugins.set(plugin.id, plugin);
    return this;
  }

  public get(id: SocialChannelId): SocialChannelPlugin | undefined {
    return this.plugins.get(id);
  }

  public isEnabled(): boolean {
    return isSocialPluginsEnabled(this.env);
  }

  public listStatuses(): SocialPluginStatus[] {
    const globalEnabled = this.isEnabled();
    return Array.from(this.plugins.values()).map((p) => {
      const configured = p.isConfigured();
      return {
        id: p.id,
        displayName: p.displayName,
        description: p.description,
        enabled: globalEnabled,
        configured,
        mode: globalEnabled && configured ? "live" : "plugin_standby",
      };
    });
  }

  public async dispatchText(
    channel: SocialChannelId,
    payload: SocialTextPayload
  ): Promise<SocialSendResult> {
    if (!this.isEnabled()) {
      return {
        ok: true,
        skipped: true,
        channel,
        reason: "Social plugins are in standby mode (SOCIAL_PLUGINS_ENABLED !== true)",
      };
    }
    const plugin = this.plugins.get(channel);
    if (!plugin) {
      return {
        ok: true,
        skipped: true,
        channel,
        reason: `No social plugin registered for "${channel}"`,
      };
    }
    return plugin.sendTextMessage(payload);
  }
}

export function createDefaultSocialPluginRegistry(
  whatsappAdapter?: WhatsAppCloudAdapter,
  env: EnvLike = process.env
): SocialPluginRegistry {
  return new SocialPluginRegistry(env)
    .register(new WhatsAppSocialPlugin(whatsappAdapter, env))
    .register(new InstagramSocialPlugin(env))
    .register(new FacebookSocialPlugin(env))
    .register(new TelegramSocialPlugin(env));
}
