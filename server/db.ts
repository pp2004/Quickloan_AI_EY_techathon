import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "@shared/schema";

const { Pool } = pg;

let pool: pg.Pool | null = null;
let db: ReturnType<typeof drizzle<typeof schema>> | null = null;

if (process.env.DATABASE_URL) {
  pool = new Pool({ connectionString: process.env.DATABASE_URL });
  db = drizzle(pool, { schema });
  console.log("[Database] Connected to PostgreSQL");
} else {
  console.log("[Database] DATABASE_URL not set - using in-memory storage");
}

export { pool, db };
export const isDatabaseConfigured = (): boolean => db !== null;
