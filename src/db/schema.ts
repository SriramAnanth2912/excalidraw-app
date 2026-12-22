import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import type { CanvasPreviewElement, CanvasScene } from "@/lib/canvases";

export const canvases = pgTable(
  "canvases",
  {
    id: uuid("id").primaryKey(),
    title: varchar("title", { length: 160 }).notNull().default("Untitled canvas"),
    scene: jsonb("scene").$type<CanvasScene>().notNull(),
    preview: jsonb("preview").$type<CanvasPreviewElement[]>().notNull().default([]),
    elementCount: integer("element_count").notNull().default(0),
    isStarred: boolean("is_starred").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("canvases_updated_at_idx").on(table.updatedAt)],
);

