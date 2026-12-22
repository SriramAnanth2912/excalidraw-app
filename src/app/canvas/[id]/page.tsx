"use client";

import { useParams } from "next/navigation";
import CanvasStudio from "@/components/CanvasStudio";

export default function CanvasPage() {
  const params = useParams<{ id: string }>();
  return <CanvasStudio canvasId={params.id} />;
}
