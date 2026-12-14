import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { createNeonAuth } from "@neon/auth/next/server";

// Ensure root env file is loaded when running inside apps/dashboard workspace
// (prefers `.env.local` in development so local dev stays isolated from production)
if (!process.env.NEON_AUTH_BASE_URL) {
  const isProd = process.env.NODE_ENV === "production";
  const preferredEnv = resolve(
    process.cwd(),
    process.env.ENV_FILE
      ? `../../${process.env.ENV_FILE}`
      : !isProd && existsSync(resolve(process.cwd(), "../../.env.local"))
        ? "../../.env.local"
        : "../../.env",
  );
  if (existsSync(preferredEnv) && typeof process.loadEnvFile === "function") {
    try {
      process.loadEnvFile(preferredEnv);
    } catch {
      // ignore if already loaded
    }
  }
}

export const isNeonAuthConfigured = Boolean(
  process.env.NEON_AUTH_BASE_URL?.trim() ||
  process.env.NODE_ENV === "production",
);

export const auth = createNeonAuth({
  baseUrl:
    process.env.NEON_AUTH_BASE_URL ||
    "https://ep-little-shadow-be1fbuks.neonauth.c-9.us-east-2.aws.neon.tech/neondb/auth",
  cookies: {
    secret:
      process.env.NEON_AUTH_COOKIE_SECRET ||
      "caterlog_neon_auth_cookie_secret_key_2026_prod_base64_valid",
  },
});
