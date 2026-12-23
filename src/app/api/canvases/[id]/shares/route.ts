import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { canvases, canvasShares } from "@/db/schema";
import { getUser, unauthorized } from "@/lib/access";
import { isCompanyEmail } from "@/lib/domain";

type RouteContext = { params: Promise<{ id: string }> };

async function handle(request: Request, { params }: RouteContext) {
  const user = await getUser(request);
  if (!user) return unauthorized();
  const { id } = await params;
  const [owned] = await db
    .select({ id: canvases.id })
    .from(canvases)
    .where(and(eq(canvases.id, id), eq(canvases.ownerId, user.id)));
  if (!owned) return Response.json({ error: "Only the owner can manage sharing." }, { status: 403 });

  if (request.method !== "GET") {
    const body = (await request.json().catch(() => null)) as { email?: unknown } | null;
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!isCompanyEmail(email)) return Response.json({ error: "Enter a company email address." }, { status: 400 });
    if (request.method === "POST") {
      await db.insert(canvasShares).values({ canvasId: id, email }).onConflictDoNothing();
    } else {
      await db.delete(canvasShares).where(and(eq(canvasShares.canvasId, id), eq(canvasShares.email, email)));
    }
  }

  const rows = await db.select({ email: canvasShares.email }).from(canvasShares).where(eq(canvasShares.canvasId, id));
  return Response.json({ emails: rows.map((row) => row.email) });
}

export { handle as GET, handle as POST, handle as DELETE };
