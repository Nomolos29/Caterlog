/**
 * Structured Audit & Error Telemetry for Caterlog Production Beta.
 * - Emits structured JSON logs (Vercel / Datadog / Logtail compatible).
 * - Optionally forwards uncaught exceptions & critical webhook/settlement failures
 *   to Sentry via native HTTP envelope when `SENTRY_DSN` is configured (zero extra deps).
 */

export interface AuditLogEvent {
  event: string;
  level?: "info" | "warn" | "error";
  vendorId?: string;
  vendorSlug?: string;
  actorEmail?: string;
  ipAddress?: string;
  meta?: Record<string, unknown>;
}

export function logAuditEvent(input: AuditLogEvent): void {
  const payload = {
    ts: new Date().toISOString(),
    service: "caterlog-api",
    level: input.level ?? "info",
    event: input.event,
    vendorId: input.vendorId,
    vendorSlug: input.vendorSlug,
    actorEmail: input.actorEmail,
    ipAddress: input.ipAddress,
    meta: input.meta,
  };
  const line = JSON.stringify(payload);
  if (payload.level === "error") {
    console.error(line);
  } else if (payload.level === "warn") {
    console.warn(line);
  } else {
    console.log(line);
  }
}

export function captureServerError(
  err: unknown,
  context?: { route?: string; vendorSlug?: string; ipAddress?: string }
): void {
  const errorObj = err instanceof Error ? err : new Error(String(err));
  logAuditEvent({
    level: "error",
    event: "server.exception",
    vendorSlug: context?.vendorSlug,
    ipAddress: context?.ipAddress,
    meta: {
      route: context?.route,
      name: errorObj.name,
      message: errorObj.message,
      stack: errorObj.stack?.split("\n").slice(0, 6).join("\n"),
    },
  });

  const dsn = process.env.SENTRY_DSN?.trim();
  if (!dsn) return;

  try {
    const parsed = new URL(dsn);
    const publicKey = parsed.username;
    const projectId = parsed.pathname.replace(/^\/+/, "");
    if (!publicKey || !projectId) return;

    const envelopeUrl = `${parsed.protocol}//${parsed.host}/api/${projectId}/envelope/`;
    const eventId = crypto.randomUUID().replace(/-/g, "");
    const header = JSON.stringify({ event_id: eventId, dsn });
    const itemHeader = JSON.stringify({ type: "event" });
    const eventPayload = JSON.stringify({
      event_id: eventId,
      timestamp: Date.now() / 1000,
      platform: "node",
      environment: process.env.NODE_ENV || "production",
      level: "error",
      tags: {
        route: context?.route || "unknown",
        vendorSlug: context?.vendorSlug || "unknown",
      },
      exception: {
        values: [
          {
            type: errorObj.name,
            value: errorObj.message,
          },
        ],
      },
    });

    void fetch(envelopeUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-sentry-envelope",
        "X-Sentry-Auth": `Sentry sentry_version=7, sentry_key=${publicKey}, sentry_client=caterlog-api/1.0`,
      },
      body: `${header}\n${itemHeader}\n${eventPayload}`,
      signal: AbortSignal.timeout(3_000),
    }).catch(() => {});
  } catch {
    // Non-fatal
  }
}
