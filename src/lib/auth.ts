import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { ALLOWED_DOMAIN, isCompanyEmail } from "@/lib/domain";

export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "pg", schema }),
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      hd: ALLOWED_DOMAIN, // only a hint to Google; enforced below
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          if (!user.emailVerified || !isCompanyEmail(user.email)) {
            throw new APIError("FORBIDDEN", { message: "Use your company account." });
          }
        },
      },
    },
  },
});
