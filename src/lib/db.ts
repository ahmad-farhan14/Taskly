import { Pool } from "pg";

const globalForPg = globalThis as unknown as {
  pool: Pool | undefined;
};

const rawUrl = process.env.DATABASE_URL ?? "";
const cleanUrl = rawUrl.split("?")[0];

export const pool =
  globalForPg.pool ??
  new Pool({
    connectionString: cleanUrl,
    ssl: {
      rejectUnauthorized: false,
    },
    max: 5,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
  });

if (process.env.NODE_ENV !== "production") {
  globalForPg.pool = pool;
}
