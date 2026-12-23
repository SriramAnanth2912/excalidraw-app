import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { canvases } from "@/db/schema";
import { accessibleTo, getUser, unauthorized } from "@/lib/access";
import {
  buildCanvasPreview,
  countCanvasElements,
  isRecord,
  type CanvasScene,
} from "@/lib/canvases";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: RouteContext) {
  try {
    const user = await getUser(request);
    if (!user) return unauthorized();
    const { id } = await params;
    const [canvas] = await db.select().from(canvases).where(and(eq(canvases.id, id), accessibleTo(user))).limit(1);
    if (!canvas) return Response.json({ error: "Canvas not found." }, { status: 404 });
    return Response.json({ canvas: { ...canvas, isOwner: canvas.ownerId === user.id } });
  } catch (error) {
    console.error("Unable to load canvas", error);
    return Response.json({ error: "This canvas could not be loaded." }, { status: 500 });
  }
}

export async function PATCH(request: Request, { params }: RouteContext) {
  try {
    const user = await getUser(request);
    if (!user) return unauthorized();
    const { id } = await params;
    const body: unknown = await request.json();
    if (!isRecord(body)) {
      return Response.json({ error: "A canvas update is required." }, { status: 400 });
    }

    const update: Partial<typeof canvases.$inferInsert> = { updatedAt: new Date() };
    if (typeof body.title === "string") {
      const title = body.title.trim();
      if (!title) return Response.json({ error: "Canvas names cannot be empty." }, { status: 400 });
      update.title = title.slice(0, 160);
    }
    if (isRecord(body.scene)) {
      const scene = body.scene as CanvasScene;
      update.scene = scene;
      update.preview = buildCanvasPreview(scene);
      update.elementCount = countCanvasElements(scene);
    }
    if (typeof body.isStarred === "boolean") update.isStarred = body.isStarred;
    if (Object.keys(update).length === 1) {
      return Response.json({ error: "No valid canvas changes were provided." }, { status: 400 });
    }

    const [current] = await db
      .select({ ownerId: canvases.ownerId })
      .from(canvases)
      .where(and(eq(canvases.id, id), accessibleTo(user)));
    if (!current) return Response.json({ error: "Canvas not found." }, { status: 404 });
    if (update.isStarred !== undefined && current.ownerId !== user.id) {
      return Response.json({ error: "Only the owner can star this canvas." }, { status: 403 });
    }
    const conditions = [eq(canvases.id, id)];
    if (update.scene) {
      if (typeof body.version !== "number") {
        return Response.json({ error: "A canvas version is required." }, { status: 400 });
      }
      conditions.push(eq(canvases.version, body.version));
    }

    const [canvas] = await db
      .update(canvases)
      .set({ ...update, ...(update.scene && { version: sql`${canvases.version} + 1` }) })
      .where(and(...conditions))
      .returning({ id: canvases.id, title: canvases.title, isStarred: canvases.isStarred, version: canvases.version });

    if (!canvas) {
      return Response.json({ error: "Someone else changed this canvas. Export your copy, then reload." }, { status: 409 });
    }
    return Response.json({ canvas });
  } catch (error) {
    console.error("Unable to update canvas", error);
    return Response.json({ error: "Your canvas could not be saved." }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: RouteContext) {
  try {
    const user = await getUser(request);
    if (!user) return unauthorized();
    const { id } = await params;
    const [canvas] = await db
      .delete(canvases)
      .where(and(eq(canvases.id, id), eq(canvases.ownerId, user.id)))
      .returning({ id: canvases.id });

    if (!canvas) return Response.json({ error: "Only the owner can delete this canvas." }, { status: 403 });
    return Response.json({ ok: true });
  } catch (error) {
    console.error("Unable to delete canvas", error);
    return Response.json({ error: "This canvas could not be deleted." }, { status: 500 });
  }
}
