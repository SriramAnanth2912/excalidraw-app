import { and, eq, exists, or } from "drizzle-orm";
import { db } from "@/db";
import { canvases, canvasShares } from "@/db/schema";
import { auth } from "@/lib/auth";
import { isCompanyEmail } from "@/lib/domain";

export async function getUser(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session || !isCompanyEmail(session.user.email)) return null;
  return { id: session.user.id, email: session.user.email.toLowerCase() };
}

/** Canvases the user owns or has been given. */
export function accessibleTo(user: { id: string; email: string }) {
  return or(
    eq(canvases.ownerId, user.id),
    exists(
      db
        .select({ email: canvasShares.email })
        .from(canvasShares)
        .where(and(eq(canvasShares.canvasId, canvases.id), eq(canvasShares.email, user.email))),
    ),
  );
}

export const unauthorized = () => Response.json({ error: "Please sign in." }, { status: 401 });
