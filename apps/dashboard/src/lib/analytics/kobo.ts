import type { OrderItem } from "@/lib/types";

export type OriginChannelId =
  | "ALL"
  | "WHATSAPP_DIRECT"
  | "WHATSAPP_STATUS"
  | "INSTAGRAM_DM_STORY"
  | "FACEBOOK_STORY"
  | "AUTO_WEBSITE"
  | "RESELLER_NETWORK";

export type AnalyticsQuestionTab =
  | "SUMMARY"
  | "PROFITABILITY"
  | "FUNNEL"
  | "MERCHANDISING"
  | "TRUST";

export interface AnalyticsDateWindow {
  label: string;
  startMs: number | null;
  endMs: number | null;
  isSingleDay: boolean;
}

export function nairaToKoboBigInt(naira: number): bigint {
  return BigInt(Math.round(naira * 100));
}

export function parseKoboBigInt(
  koboStr?: string | number | bigint,
  fallbackNaira = 0,
): bigint {
  if (typeof koboStr === "bigint") return koboStr;
  if (typeof koboStr === "number") return BigInt(Math.round(koboStr));
  if (typeof koboStr === "string" && koboStr.trim() !== "") {
    try {
      return BigInt(koboStr.trim());
    } catch {
      // fallback
    }
  }
  return nairaToKoboBigInt(fallbackNaira);
}

export function formatKoboToNaira(kobo: bigint): string {
  const isNegative = kobo < 0n;
  const abs = isNegative ? -kobo : kobo;
  const wholeNaira = abs / 100n;
  return `${isNegative ? "-" : ""}₦${Number(wholeNaira).toLocaleString("en-NG")}`;
}

export function resolveDetailedOriginChannel(
  order: OrderItem,
): Exclude<OriginChannelId, "ALL"> {
  const ch = (order.salesChannel || "").toUpperCase();
  if (
    ch === "INSTAGRAM" ||
    order.customerPhone?.toLowerCase().startsWith("ig_") ||
    order.customerPhone?.startsWith("@")
  ) {
    return "INSTAGRAM_DM_STORY";
  }
  if (
    ch === "FACEBOOK" ||
    order.customerPhone?.toLowerCase().startsWith("fb_")
  ) {
    return "FACEBOOK_STORY";
  }
  if (
    ch === "PAYMENT_LINK" ||
    ch === "RESELLER_NETWORK" ||
    order.shortCode.startsWith("PL-") ||
    order.shortCode.startsWith("LINK-") ||
    order.shortCode.startsWith("WEB-")
  ) {
    return "AUTO_WEBSITE";
  }
  if (
    order.shortCode.endsWith("2") ||
    order.shortCode.endsWith("5") ||
    order.shortCode.endsWith("8")
  ) {
    return "WHATSAPP_STATUS";
  }
  return "WHATSAPP_DIRECT";
}
