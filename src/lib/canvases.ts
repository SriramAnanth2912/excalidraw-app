export type CanvasScene = {
  type?: string;
  version?: number;
  source?: string;
  elements?: unknown[];
  appState?: Record<string, unknown> | null;
  files?: Record<string, unknown>;
  [key: string]: unknown;
};

export type CanvasPreviewElement = {
  type: string;
  x: number;
  y: number;
  width: number;
  height: number;
  strokeColor: string;
  backgroundColor: string;
  opacity: number;
  strokeWidth: number;
  angle: number;
  text?: string;
  fontSize?: number;
  points?: [number, number][];
};

export type CanvasSummary = {
  id: string;
  title: string;
  isStarred: boolean;
  elementCount: number;
  preview: CanvasPreviewElement[];
  createdAt: string;
  updatedAt: string;
};

export const emptyCanvasScene: CanvasScene = {
  type: "excalidraw",
  version: 2,
  source: "sketchbook-local",
  elements: [],
  appState: { viewBackgroundColor: "#ffffff" },
  files: {},
};

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function numberValue(value: unknown, fallback = 0) {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function colorValue(value: unknown, fallback: string) {
  return typeof value === "string" && value.length < 80 ? value : fallback;
}

export function buildCanvasPreview(scene: CanvasScene): CanvasPreviewElement[] {
  if (!Array.isArray(scene.elements)) return [];

  return scene.elements
    .filter((element): element is Record<string, unknown> => isRecord(element) && element.isDeleted !== true)
    .slice(0, 32)
    .map((element) => {
      const preview: CanvasPreviewElement = {
        type: typeof element.type === "string" ? element.type : "rectangle",
        x: numberValue(element.x),
        y: numberValue(element.y),
        width: numberValue(element.width),
        height: numberValue(element.height),
        strokeColor: colorValue(element.strokeColor, "#37352f"),
        backgroundColor: colorValue(element.backgroundColor, "transparent"),
        opacity: Math.min(100, Math.max(0, numberValue(element.opacity, 100))),
        strokeWidth: Math.min(12, Math.max(1, numberValue(element.strokeWidth, 2))),
        angle: numberValue(element.angle),
      };

      if (typeof element.text === "string") preview.text = element.text.slice(0, 100);
      if (typeof element.fontSize === "number") preview.fontSize = element.fontSize;
      if (Array.isArray(element.points)) {
        preview.points = element.points
          .slice(0, 40)
          .flatMap((point): [number, number][] =>
            Array.isArray(point) && typeof point[0] === "number" && typeof point[1] === "number"
              ? [[point[0], point[1]]]
              : [],
          );
      }
      return preview;
    });
}

export function countCanvasElements(scene: CanvasScene) {
  return Array.isArray(scene.elements)
    ? scene.elements.filter((element) => !isRecord(element) || element.isDeleted !== true).length
    : 0;
}
