import pg from "pg";

const { Client } = pg;
const connectionString = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!connectionString) {
  console.error("Missing DATABASE_URL / DATABASE_URL_UNPOOLED");
  process.exit(1);
}

const client = new Client({ connectionString });
await client.connect();

try {
  console.log("[DDL] Applying zero-data-loss ActiveCartHold table...");
  await client.query(`
    CREATE TABLE IF NOT EXISTS "ActiveCartHold" (
      "id" UUID NOT NULL DEFAULT gen_random_uuid(),
      "sessionKey" TEXT NOT NULL,
      "channel" TEXT NOT NULL DEFAULT 'WEB_STOREFRONT',
      "storeVendorId" UUID NOT NULL,
      "storeVendorSlug" TEXT NOT NULL,
      "canonicalProductId" UUID NOT NULL,
      "productSku" TEXT NOT NULL,
      "variantKey" TEXT NOT NULL DEFAULT '',
      "quantity" INTEGER NOT NULL,
      "expiresAt" TIMESTAMP(3) NOT NULL,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "ActiveCartHold_pkey" PRIMARY KEY ("id")
    );
  `);
  await client.query(`
    CREATE UNIQUE INDEX IF NOT EXISTS "ActiveCartHold_sessionKey_canonicalProductId_variantKey_key"
      ON "ActiveCartHold" ("sessionKey", "canonicalProductId", "variantKey");
  `);
  await client.query(`
    CREATE INDEX IF NOT EXISTS "ActiveCartHold_canonicalProductId_expiresAt_idx"
      ON "ActiveCartHold" ("canonicalProductId", "expiresAt");
  `);
  await client.query(`
    CREATE INDEX IF NOT EXISTS "ActiveCartHold_storeVendorSlug_expiresAt_idx"
      ON "ActiveCartHold" ("storeVendorSlug", "expiresAt");
  `);
  await client.query(`
    CREATE INDEX IF NOT EXISTS "ActiveCartHold_expiresAt_idx"
      ON "ActiveCartHold" ("expiresAt");
  `);
  console.log("[DDL] ActiveCartHold table & indexes ready!");
} finally {
  await client.end();
}
