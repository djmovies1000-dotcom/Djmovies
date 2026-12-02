import { defineConfig } from "drizzle-kit";

// `drizzle-kit generate` only diffs the schema against the committed snapshots and
// never connects, so it must work without DATABASE_URL (e.g. in CI and builds).
// Commands that talk to the database (`migrate`, `push`, `studio`) still need it,
// and drizzle-kit reports a clear error when credentials are missing.
const connectionString = process.env.DATABASE_URL;

export default defineConfig({
  schema: "./drizzle/schema.ts",
  out: "./drizzle",
  dialect: "mysql",
  ...(connectionString ? { dbCredentials: { url: connectionString } } : {}),
});
