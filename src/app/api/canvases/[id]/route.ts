import { eq } from "drizzle-orm";
import { db } from "@/db";
import { canvases } from "@/db/schema";
import {
  buildCanvasPreview,
  countCanvasElements,
  isRecord,
  type CanvasScene,
} from "@/lib/canvases";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const [canvas] = await db.select().from(canvases).where(eq(canvases.id, id)).limit(1);
    if (!canvas) return Response.json({ error: "Canvas not found." }, { status: 404 });
    return Response.json({ canvas });
  } catch (error) {
    console.error("Unable to load canvas", error);
    return Response.json({ error: "This canvas could not be loaded." }, { status: 500 });
  }
}

export async function PATCH(request: Request, { params }: RouteContext) {
  try {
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

    const [canvas] = await db
      .update(canvases)
      .set(update)
      .where(eq(canvases.id, id))
      .returning({ id: canvases.id, title: canvases.title, isStarred: canvases.isStarred });

    if (!canvas) return Response.json({ error: "Canvas not found." }, { status: 404 });
    return Response.json({ canvas });
  } catch (error) {
    console.error("Unable to update canvas", error);
    return Response.json({ error: "Your canvas could not be saved." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const [canvas] = await db
      .delete(canvases)
      .where(eq(canvases.id, id))
      .returning({ id: canvases.id });

    if (!canvas) return Response.json({ error: "Canvas not found." }, { status: 404 });
    return Response.json({ ok: true });
  } catch (error) {
    console.error("Unable to delete canvas", error);
    return Response.json({ error: "This canvas could not be deleted." }, { status: 500 });
  }
}
