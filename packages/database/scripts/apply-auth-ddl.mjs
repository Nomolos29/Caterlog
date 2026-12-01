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
  const tablesRes = await client.query(
    "SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename"
  );
  const tables = tablesRes.rows.map((r) => r.tablename);
  console.log("Existing tables:", tables.join(", "));

  await client.query(`
    CREATE TABLE IF NOT EXISTS "AccountUser" (
      "id" UUID NOT NULL DEFAULT gen_random_uuid(),
      "email" TEXT NOT NULL,
      "passwordHash" TEXT NOT NULL,
      "fullName" TEXT NOT NULL,
      "phone" TEXT,
      "primaryVendorId" UUID,
      "failedLoginAttempts" INTEGER NOT NULL DEFAULT 0,
      "lockedUntil" TIMESTAMP(3),
      "emailVerifiedAt" TIMESTAMP(3),
      "lastLoginAt" TIMESTAMP(3),
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "AccountUser_pkey" PRIMARY KEY ("id")
    );
  `);
  await client.query(`CREATE UNIQUE INDEX IF NOT EXISTS "AccountUser_email_key" ON "AccountUser"("email");`);
  await client.query(`CREATE INDEX IF NOT EXISTS "AccountUser_email_idx" ON "AccountUser"("email");`);
  await client.query(`CREATE INDEX IF NOT EXISTS "AccountUser_primaryVendorId_idx" ON "AccountUser"("primaryVendorId");`);

  if (tables.includes("Vendor")) {
    await client.query(`ALTER TABLE "Vendor" ALTER COLUMN "whatsappPhone" DROP NOT NULL;`);
  }
  if (tables.includes("VendorAuthSession")) {
    await client.query(`ALTER TABLE "VendorAuthSession" ADD COLUMN IF NOT EXISTS "userId" UUID;`);
    await client.query(`ALTER TABLE "VendorAuthSession" ADD COLUMN IF NOT EXISTS "role" TEXT;`);
    await client.query(`ALTER TABLE "VendorAuthSession" ADD COLUMN IF NOT EXISTS "revokedAt" TIMESTAMP(3);`);
    await client.query(`ALTER TABLE "VendorAuthSession" ADD COLUMN IF NOT EXISTS "ipAddress" TEXT;`);
    await client.query(`CREATE INDEX IF NOT EXISTS "VendorAuthSession_userId_expiresAt_idx" ON "VendorAuthSession"("userId", "expiresAt");`);
  }
  console.log("Auth DDL applied successfully.");
} finally {
  await client.end();
}
