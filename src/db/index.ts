import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL;

declare global {
  var __vivcasaSql: ReturnType<typeof postgres> | undefined;
}

const client =
  globalThis.__vivcasaSql ??
  postgres(connectionString ?? "postgresql://placeholder:placeholder@localhost:5432/postgres", {
    // Disable prepared statements for compatibility with Supabase Transaction Pooler (PgBouncer)
    prepare: false,
    max: 10,
  });

if (process.env.NODE_ENV !== "production") {
  globalThis.__vivcasaSql = client;
}

export const db = drizzle(client, { schema });
