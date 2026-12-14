/**
 * `npm run check:env` — validates integration configuration before starting.
 *
 * Prints the resolved mode for Monnify, WhatsApp and the WhatsApp catalog, then
 * lists credential problems. Exits non-zero when a non-mock integration is
 * missing required values, so CI or a preflight step can catch misconfiguration.
 */
import { existsSync } from "node:fs";
import { resolveDataMode } from "../apps/api/src/bootstrap.ts";
import {
  describeIntegrationConfig,
  resolveIntegrationConfig,
  validateIntegrationConfig,
} from "../packages/integrations/src/config.ts";

const isProd = process.env.NODE_ENV === "production";
const envFile =
  process.env.ENV_FILE ?? (!isProd && existsSync(".env.local") ? ".env.local" : ".env");
if (existsSync(envFile) && typeof process.loadEnvFile === "function") {
  try {
    process.loadEnvFile(envFile);
  } catch (err) {
    console.warn(`Could not load ${envFile}:`, err);
  }
} else if (!existsSync(envFile)) {
  console.log(`No ${envFile} found; validating the process environment only.\n`);
}

const config = resolveIntegrationConfig(process.env);
const issues = validateIntegrationConfig(config);
const summary = describeIntegrationConfig(config);
const dataMode = resolveDataMode(process.env);
const databaseIssue =
  dataMode === "database" && !process.env.DATABASE_URL?.trim()
    ? "DATA_MODE=database requires DATABASE_URL to be set."
    : null;

let dbTarget = "(unset)";
try {
  if (process.env.DATABASE_URL) {
    const parsed = new URL(process.env.DATABASE_URL);
    const kind = /neon\.tech/i.test(parsed.hostname) ? "PRODUCTION (Neon)" : "LOCAL DEV";
    dbTarget = `${kind} -> ${parsed.hostname}:${parsed.port || "5432"}${parsed.pathname}`;
  }
} catch {
  dbTarget = "(invalid DATABASE_URL)";
}

console.log("Caterlog integration preflight");
console.log("──────────────────────────────");
console.log(`Env file         : ${envFile}`);
console.log(`Database target  : ${dbTarget}`);
console.log(`Data mode        : ${dataMode}`);
console.log(`Monnify          : ${config.monnify.mode} (${config.monnify.baseUrl})`);
console.log(`WhatsApp Cloud   : ${config.whatsapp.mode}`);
console.log(`WhatsApp Catalog : ${config.catalog.mode}`);
console.log("");
console.log(`Monnify credentials ready  : ${summary.monnify.credentialsConfigured}`);
console.log(`WhatsApp credentials ready : ${summary.whatsapp.credentialsConfigured}`);
console.log(`Catalog credentials ready  : ${summary.catalog.credentialsConfigured}`);

const databaseErrors = databaseIssue ? [databaseIssue] : [];
if (databaseIssue) {
  console.log("\nIssues:");
  console.log(`✖ [database] DATABASE_URL: ${databaseIssue}`);
}

if (issues.length > 0) {
  if (!databaseIssue) console.log("\nIssues:");
  for (const issue of issues) {
    const icon = issue.severity === "error" ? "✖" : "⚠";
    console.log(`${icon} [${issue.provider}] ${issue.variable}: ${issue.message}`);
  }
}

const errors = [
  ...databaseErrors,
  ...issues.filter((issue) => issue.severity === "error").map((issue) => issue.message),
];
if (errors.length > 0) {
  console.error(`\n${errors.length} configuration error(s). Fix them before starting the API.`);
  process.exit(1);
}

console.log("\n✓ Configuration is valid.");
if (config.monnify.mode === "mock") {
  console.log(
    "  Monnify is in mock mode: dashboard simulations work, no real transfers occur."
  );
}
if (config.whatsapp.mode === "mock") {
  console.log("  WhatsApp is in mock mode: messages are captured in the in-memory outbox.");
}
