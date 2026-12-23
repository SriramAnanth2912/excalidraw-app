"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { serializeAsJSON } from "@excalidraw/excalidraw";
import type {
  AppState,
  BinaryFileData,
  BinaryFiles,
  ExcalidrawImperativeAPI,
  ExcalidrawInitialDataState,
} from "@excalidraw/excalidraw/types";
import type { OrderedExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import { Icon } from "@/components/Icons";
import ShareButton from "@/components/ShareButton";
import { isRecord, type CanvasScene } from "@/lib/canvases";

const Excalidraw = dynamic(
  async () => (await import("@excalidraw/excalidraw")).Excalidraw,
  { ssr: false, loading: () => <div className="editor-loading-canvas"><span className="loading-spinner" />Opening your drawing tools…</div> },
);

type CanvasDetail = {
  canvas: {
    id: string;
    title: string;
    isStarred: boolean;
    scene: CanvasScene;
  };
};
type SaveState = "saved" | "saving" | "error";

function apiError(data: unknown, fallback: string) {
  if (isRecord(data) && typeof data.error === "string") return data.error;
  return fallback;
}

function safeFileName(name: string) {
  return name.trim().replace(/[\\/:*?"<>|]+/g, "-").replace(/\s+/g, " ").slice(0, 100) || "canvas";
}

function extractFiles(value: unknown): BinaryFiles {
  if (!isRecord(value)) return {};
  return value as BinaryFiles;
}

export default function CanvasStudio({ canvasId }: { canvasId: string }) {
  const [canvasTitle, setCanvasTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [initialData, setInitialData] = useState<ExcalidrawInitialDataState | null>(null);
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [isStarred, setIsStarred] = useState(false);
  const [isRenaming, setIsRenaming] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [toolbarError, setToolbarError] = useState("");
  const [canvasesCount, setCanvasesCount] = useState<number | null>(null);
  const apiRef = useRef<ExcalidrawImperativeAPI | null>(null);
  const importRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestSceneRef = useRef<CanvasScene | null>(null);
  const changeVersionRef = useRef(0);
  const saveQueueRef = useRef<Promise<void>>(Promise.resolve());
  const editorLoadedRef = useRef(false);
  const titleInputRef = useRef<HTMLInputElement>(null);

  const versionRef = useRef(0);
  const contentRef = useRef("");
  const [isOwner, setIsOwner] = useState(false);

  const persistScene = useCallback((scene: CanvasScene, version: number) => {
    setSaveState("saving");
    saveQueueRef.current = saveQueueRef.current
      .then(async () => {
        const response = await fetch(`/api/canvases/${canvasId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ scene, version: versionRef.current }),
        });
        const data: unknown = await response.json();
        if (!response.ok) throw new Error(apiError(data, "Your drawing could not be saved."));
        versionRef.current = (data as { canvas: { version: number } }).canvas.version;
        if (version === changeVersionRef.current) setSaveState("saved");
      })
      .catch((error: unknown) => {
        console.error("Canvas autosave failed", error);
        setSaveState("error");
        setToolbarError(error instanceof Error ? error.message : "Your drawing could not be saved.");
      });
  }, [canvasId]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError("");
    setNotFound(false);
    setInitialData(null);
    editorLoadedRef.current = false;

    const loadCanvas = async () => {
      try {
        const response = await fetch(`/api/canvases/${canvasId}`, { cache: "no-store" });
        const data: unknown = await response.json();
        if (!response.ok) {
          if (response.status === 404) {
            if (active) setNotFound(true);
            return;
          }
          throw new Error(apiError(data, "This canvas could not be opened."));
        }
        if (!isRecord(data) || !isRecord(data.canvas)) throw new Error("This canvas could not be opened.");
        const canvas = data.canvas as unknown as CanvasDetail["canvas"];
        const scene = isRecord(canvas.scene) ? canvas.scene as CanvasScene : {};
        const dataForEditor = {
          ...scene,
          elements: Array.isArray(scene.elements) ? scene.elements : [],
          appState: isRecord(scene.appState) ? scene.appState : { viewBackgroundColor: "#ffffff" },
          files: extractFiles(scene.files),
        } as ExcalidrawInitialDataState;
        if (!active) return;
        setCanvasTitle(canvas.title || "Untitled canvas");
        setNameDraft(canvas.title || "Untitled canvas");
        setIsStarred(canvas.isStarred === true);
        setInitialData(dataForEditor);
        const loaded = canvas as unknown as { version: number; isOwner: boolean };
        versionRef.current = loaded.version;
        contentRef.current = "";
        setIsOwner(loaded.isOwner);
        latestSceneRef.current = scene;
        editorLoadedRef.current = true;
        setSaveState("saved");
      } catch (error) {
        if (active) setLoadError(error instanceof Error ? error.message : "This canvas could not be opened.");
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadCanvas();
    return () => { active = false; };
  }, [canvasId]);

  useEffect(() => {
    let active = true;
    fetch("/api/canvases", { cache: "no-store" })
      .then((response) => response.json())
      .then((data: unknown) => {
        if (active && isRecord(data) && Array.isArray(data.canvases)) setCanvasesCount(data.canvases.length);
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);

  useEffect(() => () => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      if (latestSceneRef.current && editorLoadedRef.current) {
        persistScene(latestSceneRef.current, changeVersionRef.current);
      }
    }
  }, [persistScene]);

  const handleChange = useCallback((
    elements: readonly OrderedExcalidrawElement[],
    appState: AppState,
    files: BinaryFiles,
  ) => {
    if (!editorLoadedRef.current) return;
    try {
      const serialized = serializeAsJSON(elements, appState, files, "local");
      const scene = JSON.parse(serialized) as CanvasScene;
      latestSceneRef.current = scene;
      const content = JSON.stringify([scene.elements, scene.files, scene.appState?.viewBackgroundColor]);
      const first = contentRef.current === "";
      if (content === contentRef.current) return;
      contentRef.current = content;
      if (first) return;
      const version = ++changeVersionRef.current;
      setSaveState("saving");
      if (timerRef.current !== null) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        persistScene(scene, version);
      }, 650);
    } catch (error) {
      console.error("Could not serialize canvas", error);
      setSaveState("error");
    }
  }, [persistScene]);

  const rename = async (event?: React.FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    const nextTitle = nameDraft.trim().slice(0, 160);
    if (!nextTitle) {
      setNameDraft(canvasTitle);
      setIsRenaming(false);
      return;
    }
    if (nextTitle === canvasTitle) {
      setIsRenaming(false);
      return;
    }
    try {
      const response = await fetch(`/api/canvases/${canvasId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: nextTitle }),
      });
      const data: unknown = await response.json();
      if (!response.ok) throw new Error(apiError(data, "This canvas could not be renamed."));
      setCanvasTitle(nextTitle);
      setNameDraft(nextTitle);
      setIsRenaming(false);
      setToolbarError("");
    } catch (error) {
      setToolbarError(error instanceof Error ? error.message : "This canvas could not be renamed.");
    }
  };

  const toggleStar = async () => {
    const nextValue = !isStarred;
    setIsStarred(nextValue);
    try {
      const response = await fetch(`/api/canvases/${canvasId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isStarred: nextValue }),
      });
      if (!response.ok) throw new Error("This canvas could not be updated.");
    } catch (error) {
      setIsStarred(!nextValue);
      setToolbarError(error instanceof Error ? error.message : "This canvas could not be updated.");
    }
  };

  const exportCanvas = () => {
    const api = apiRef.current;
    if (!api) return;
    const contents = serializeAsJSON(api.getSceneElements(), api.getAppState(), api.getFiles(), "local");
    const url = URL.createObjectURL(new Blob([contents], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${safeFileName(canvasTitle)}.excalidraw`;
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const importCanvas = async (file?: File) => {
    if (!file || !apiRef.current) return;
    setToolbarError("");
    try {
      const parsed: unknown = JSON.parse(await file.text());
      if (!isRecord(parsed) || !Array.isArray(parsed.elements)) throw new Error("That file does not contain an Excalidraw scene.");
      const elements = parsed.elements as OrderedExcalidrawElement[];
      const appState = isRecord(parsed.appState) ? parsed.appState as unknown as AppState : {} as AppState;
      const files = extractFiles(parsed.files);
      apiRef.current.updateScene({ elements, appState });
      const importedFiles = Object.values(files) as BinaryFileData[];
      if (importedFiles.length) apiRef.current.addFiles(importedFiles);
      setToolbarError("");
    } catch (error) {
      setToolbarError(error instanceof Error ? error.message : "That file could not be imported.");
    } finally {
      if (importRef.current) importRef.current.value = "";
    }
  };

  const openRename = () => {
    setNameDraft(canvasTitle);
    setIsRenaming(true);
    window.setTimeout(() => titleInputRef.current?.focus(), 0);
  };

  if (loading) {
    return <main className="editor-shell editor-shell-loading"><div className="editor-loading-card"><span className="loading-spinner" /><strong>Finding your canvas…</strong><p>Getting your tools ready.</p></div></main>;
  }

  if (notFound || loadError || !initialData) {
    return (
      <main className="editor-shell editor-shell-loading">
        <div className="editor-loading-card editor-error-card">
          <div className="editor-error-mark"><Icon name="file" size={23} /></div>
          <strong>{notFound ? "Canvas not found" : "Couldn’t open this canvas"}</strong>
          <p>{notFound ? "It may have been removed from your library." : loadError || "Try opening it again from your canvas library."}</p>
          <Link href="/" className="primary-button"><Icon name="arrow-left" size={17} />Back to your canvases</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="editor-shell">
      <header className="editor-topbar">
        <div className="editor-topbar-left">
          <Link href="/" className="editor-back-link"><span className="editor-back-icon"><Icon name="arrow-left" size={17} /></span><span>All canvases</span></Link>
          <span className="editor-topbar-divider" />
          {isRenaming ? (
            <form className="editor-title-form" onSubmit={(event) => void rename(event)}>
              <input ref={titleInputRef} aria-label="Canvas name" maxLength={160} value={nameDraft} onChange={(event) => setNameDraft(event.target.value)} onBlur={() => void rename()} />
              <button className="title-save-button" type="submit" aria-label="Save canvas name"><Icon name="check" size={16} /></button>
            </form>
          ) : (
            <button className="editor-title-button" type="button" onClick={openRename} title="Rename canvas"><span>{canvasTitle}</span><Icon name="edit" size={14} /></button>
          )}
          <button className={`editor-star-button${isStarred ? " is-starred" : ""}`} type="button" onClick={() => void toggleStar()} aria-label={isStarred ? "Unstar canvas" : "Star canvas"} title={isStarred ? "Unstar canvas" : "Star canvas"}><Icon name="star" size={17} filled={isStarred} /></button>
          <span className={`save-indicator save-indicator-${saveState}`} aria-live="polite">
            {saveState === "saving" ? <span className="save-spinner" /> : <Icon name={saveState === "saved" ? "check" : "close"} size={14} />}
            {saveState === "saving" ? "Saving" : saveState === "error" ? "Save issue" : "Saved"}
          </span>
        </div>
        <div className="editor-topbar-right">
          {canvasesCount !== null && <span className="editor-canvas-count"><Icon name="grid" size={15} />{canvasesCount} {canvasesCount === 1 ? "canvas" : "canvases"}</span>}
          {isOwner && <ShareButton canvasId={canvasId} />}
          <button className="editor-toolbar-button editor-import-button" type="button" onClick={() => importRef.current?.click()}><Icon name="import" size={16} /><span>Import</span></button>
          <button className="editor-toolbar-button editor-export-button" type="button" onClick={exportCanvas}><Icon name="download" size={16} /><span>Export</span></button>
        </div>
      </header>
      {toolbarError && <div className="editor-inline-error" role="alert"><span>{toolbarError}</span><button type="button" onClick={() => setToolbarError("")} aria-label="Dismiss"><Icon name="close" size={15} /></button></div>}
      <section className="editor-canvas" aria-label="Drawing canvas">
        <Excalidraw
          initialData={initialData}
          onChange={handleChange}
          excalidrawAPI={(api) => { apiRef.current = api; }}
          UIOptions={{ canvasActions: { loadScene: false, saveToActiveFile: false } }}
        />
      </section>
      <input ref={importRef} className="visually-hidden" type="file" accept=".excalidraw,.json,application/json" onChange={(event) => void importCanvas(event.target.files?.[0])} />
    </main>
  );
}
