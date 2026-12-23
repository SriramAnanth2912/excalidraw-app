import { randomUUID } from "node:crypto";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { canvases } from "@/db/schema";
import { accessibleTo, getUser, unauthorized } from "@/lib/access";
import {
  buildCanvasPreview,
  countCanvasElements,
  emptyCanvasScene,
  isRecord,
  type CanvasScene,
} from "@/lib/canvases";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const user = await getUser(request);
    if (!user) return unauthorized();
    const records = await db
      .select({
        id: canvases.id,
        title: canvases.title,
        isStarred: canvases.isStarred,
        elementCount: canvases.elementCount,
        preview: canvases.preview,
        createdAt: canvases.createdAt,
        updatedAt: canvases.updatedAt,
      })
      .from(canvases)
      .where(accessibleTo(user))
      .orderBy(desc(canvases.updatedAt));

    return Response.json({ canvases: records });
  } catch (error) {
    console.error("Unable to load canvases", error);
    return Response.json({ error: "Your canvas library could not be loaded." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getUser(request);
    if (!user) return unauthorized();
    const body: unknown = await request.json();
    if (!isRecord(body)) {
      return Response.json({ error: "A canvas payload is required." }, { status: 400 });
    }

    const scene = isRecord(body.scene)
      ? (body.scene as CanvasScene)
      : { ...emptyCanvasScene };
    const title = typeof body.title === "string" && body.title.trim()
      ? body.title.trim().slice(0, 160)
      : "Untitled canvas";
    const id = randomUUID();
    const [canvas] = await db
      .insert(canvases)
      .values({
        id,
        ownerId: user.id,
        title,
        scene,
        preview: buildCanvasPreview(scene),
        elementCount: countCanvasElements(scene),
        isStarred: body.isStarred === true,
      })
      .returning({ id: canvases.id, title: canvases.title });

    return Response.json({ canvas }, { status: 201 });
  } catch (error) {
    console.error("Unable to create canvas", error);
    return Response.json({ error: "This canvas could not be created." }, { status: 500 });
  }
}
