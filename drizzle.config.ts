import { loadEnvConfig } from "@next/env";
import { defineConfig } from "drizzle-kit";

// drizzle-kit runs outside Next.js, so it doesn't read .env.local by itself.
// @next/env loads the env files exactly the way Next.js does.
loadEnvConfig(process.cwd());

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is missing. Copy .env.example to .env.local.");
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts", // where our tables are described in TypeScript
  out: "./drizzle", // where generated SQL migration files go
  dbCredentials: { url: process.env.DATABASE_URL },
  strict: true, // ask before running risky changes (like dropping a column)
  verbose: true,
});
