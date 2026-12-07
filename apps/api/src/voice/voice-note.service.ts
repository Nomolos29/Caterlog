import type { RuntimeProduct } from "../runtime-types.ts";

export interface ParsedVoiceCommerceIntent {
  intent: "BOOKING" | "ORDER" | "INQUIRY";
  matchedProduct?: RuntimeProduct;
  quantity: number;
  targetDeliveryDate?: string;
  deliveryAddress?: string;
  notes: string;
}

/**
 * Encodes an inbound voice note audio buffer (.ogg/.opus/.webm/.mp4) into a compact
 * playable data URL (capped at 1.5MB) so vendors can play customer voice notes directly
 * in the Dashboard with ZERO third-party AI or storage costs.
 */
export function encodeVoiceNoteDataUrl(
  buffer?: Buffer,
  mimeType = "audio/ogg"
): string | undefined {
  if (!buffer || buffer.length === 0) return undefined;
  if (buffer.length > 1_500_000) return undefined;
  const cleanMime = mimeType.split(";")[0]?.trim() || "audio/ogg";
  return `data:${cleanMime};base64,${buffer.toString("base64")}`;
}

const WORD_TO_NUMBER: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  dozen: 12,
  fifteen: 15,
  twenty: 20,
  thirty: 30,
  fifty: 50,
  hundred: 100,
};

function extractSpokenQuantity(text: string): number {
  const lower = text.toLowerCase();
  if (lower.includes("half a dozen") || lower.includes("half dozen")) return 6;
  if (lower.includes("a dozen") || lower.includes("one dozen")) return 12;

  const digitMatch = lower.match(
    /\b(\d{1,4})\s*(?:pcs|pieces|units|pairs|packs|boxes|bottles|bags|sets|of|x)?\b/
  );
  if (digitMatch) {
    const n = Number.parseInt(digitMatch[1]!, 10);
    if (n >= 1 && n <= 500) return n;
  }

  for (const [word, num] of Object.entries(WORD_TO_NUMBER)) {
    const re = new RegExp(`\\b${word}\\b`, "i");
    if (re.test(lower)) return num;
  }
  return 1;
}

function extractTargetDate(text: string): string | undefined {
  const lower = text.toLowerCase();
  const isoMatch = text.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
  if (isoMatch) return isoMatch[1];

  const now = new Date();
  if (lower.includes("tomorrow")) {
    return new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  }
  if (lower.includes("next week")) {
    return new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  }
  if (lower.includes("next month")) {
    return new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  }
  const inDays = lower.match(/in\s+(\d{1,2})\s+days?/);
  if (inDays) {
    const days = Math.min(90, Math.max(1, Number.parseInt(inDays[1]!, 10)));
    return new Date(now.getTime() + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  }
  return undefined;
}

function extractDeliveryAddress(text: string): string | undefined {
  const match = text.match(
    /(?:deliver(?:\s+it)?\s+to|send(?:\s+it)?\s+to|address\s+is|location\s+is)\s+([^.!?]{5,120})/i
  );
  return match?.[1]?.trim();
}

function fuzzyMatchProduct(
  transcript: string,
  products: RuntimeProduct[]
): RuntimeProduct | undefined {
  const lower = transcript.toLowerCase();
  for (const p of products) {
    if (p.skuCode && lower.includes(p.skuCode.toLowerCase())) return p;
  }
  for (const p of products) {
    if (p.name && lower.includes(p.name.toLowerCase())) return p;
  }
  const spokenTokens = new Set(
    lower
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length >= 3)
      .map((t) => (t.endsWith("s") && t.length > 3 ? t.slice(0, -1) : t))
  );

  let best: { product: RuntimeProduct; score: number } | null = null;
  for (const p of products) {
    const nameTokens = p.name
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length >= 3)
      .map((t) => (t.endsWith("s") && t.length > 3 ? t.slice(0, -1) : t));
    if (nameTokens.length === 0) continue;
    let hits = 0;
    for (const nt of nameTokens) {
      if (spokenTokens.has(nt)) hits += 1;
    }
    const score = hits / nameTokens.length;
    if (hits > 0 && (!best || score > best.score)) {
      best = { product: p, score };
    }
  }
  return best && best.score >= 0.34 ? best.product : undefined;
}

/**
 * 100% Free, Zero-AI deterministic rule parser for local/on-device transcripts.
 */
export function parseVoiceOrderOrBookingIntent(
  transcript: string,
  products: RuntimeProduct[]
): ParsedVoiceCommerceIntent {
  const lower = transcript.toLowerCase();
  const matchedProduct = fuzzyMatchProduct(transcript, products);
  const quantity = extractSpokenQuantity(transcript);
  const targetDeliveryDate = extractTargetDate(transcript);
  const deliveryAddress = extractDeliveryAddress(transcript);

  const isExplicitBooking =
    /\b(book|booking|pre-?order|reserve\s+for|deposit|wedding|event|party|catering|bulk\s+order|moq|wholesale)\b/i.test(
      lower
    ) ||
    Boolean(
      matchedProduct?.customFields?.isBookable === "true" &&
        (targetDeliveryDate || quantity >= 5)
    );

  const isExplicitOrder =
    /\b(order|buy|want|need|get\s+me|send\s+me|deliver|i\s+wan|abeg\s+send|pay\s+for|checkout|add\s+to\s+cart)\b/i.test(
      lower
    );

  const intent: ParsedVoiceCommerceIntent["intent"] = isExplicitBooking
    ? "BOOKING"
    : isExplicitOrder || matchedProduct
    ? "ORDER"
    : "INQUIRY";

  return {
    intent,
    matchedProduct,
    quantity,
    targetDeliveryDate,
    deliveryAddress,
    notes: `Voice Note: "${transcript}"`,
  };
}
