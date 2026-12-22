import { defineConfig } from "drizzle-kit";
import { config } from "dotenv";

// Next.js uses .env.local by default, so we tell dotenv to load it
config({ path: ".env.local" });

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
});