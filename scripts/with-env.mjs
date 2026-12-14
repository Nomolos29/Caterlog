#!/usr/bin/env node
/**
 * Runs a command with the appropriate repository env file loaded into the child process.
 *
 * Resolution order:
 *   1. Explicit `ENV_FILE` environment variable (e.g. `ENV_FILE=.env`)
 *   2. In development (default): `.env.local` (isolated local PostgreSQL) if present
 *   3. In production (`NODE_ENV=production`) or fallback: `.env`
 *
 * Safety guard: Refuses to run DB commands against a remote Neon/production
 * database unless `CATERLOG_ALLOW_PROD_DB=true` is explicitly set.
 */
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";

const isProd = process.env.NODE_ENV === "production";
const envFile =
  process.env.ENV_FILE ||
  (!isProd && existsSync(".env.local") ? ".env.local" : ".env");

if (existsSync(envFile)) {
  if (typeof process.loadEnvFile === "function") {
    process.loadEnvFile(envFile);
  } else {
    const { config } = await import("dotenv");
    config({ path: envFile, override: true });
  }
}

const dbUrl = process.env.DATABASE_URL || "";
let dbHost = "(unset)";
let dbName = "";
try {
  if (dbUrl) {
    const parsed = new URL(dbUrl);
    dbHost = `${parsed.hostname}:${parsed.port || "5432"}`;
    dbName = parsed.pathname.replace(/^\/+/, "");
  }
} catch {
  dbHost = "(invalid URL)";
}

const isRemoteNeon = /neon\.tech/i.test(dbHost);
if (isRemoteNeon && !isProd && process.env.CATERLOG_ALLOW_PROD_DB !== "true") {
  console.error(
    `\n🛑 BLOCKED: Refusing to run against production Neon database (${dbHost}/${dbName}) from dev.\n` +
      `   Local dev should use .env.local (localhost:5432/caterlog_dev).\n` +
      `   If you intentionally want to target Neon, re-run with:\n` +
      `   CATERLOG_ALLOW_PROD_DB=true ENV_FILE=.env <command>\n`
  );
  process.exit(1);
}

console.log(
  `[${isRemoteNeon ? "PRODUCTION" : "LOCAL DEV"}] env=${envFile} · db=${dbHost}${dbName ? `/${dbName}` : ""}`
);

const [command, ...args] = process.argv.slice(2);
if (!command) {
  console.error("Usage: node scripts/with-env.mjs <command> [...args]");
  process.exit(1);
}

const child = spawn(command, args, {
  stdio: "inherit",
  env: process.env,
  shell: process.platform === "win32",
});

child.on("error", (err) => {
  console.error(`Failed to run "${command}":`, err);
  process.exit(1);
});
child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 1);
});
