"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/Icons";
import type { CanvasPreviewElement, CanvasScene, CanvasSummary } from "@/lib/canvases";

function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 36 36" fill="none">
        <path d="M9 8.5c0-1 1.1-1.7 2-1l16 11.6c1 .7.8 2.2-.4 2.6l-5.8 2-2.1 5.7c-.4 1.2-2 1.3-2.6.3L6.7 13c-.7-1 .1-2.1 1.2-2.1h8" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="m19.2 22 4.8 5.2" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="26.5" cy="8.5" r="2" fill="currentColor" />
      </svg>
    </span>
  );
}

function HeroArtwork() {
  return (
    <div className="hero-art" aria-hidden="true">
      <div className="hero-orbit hero-orbit-one" />
      <div className="hero-orbit hero-orbit-two" />
      <div className="hero-note hero-note-back"><span>little ideas</span><span className="hero-note-mark">✳</span></div>
      <div className="hero-note hero-note-front">
        <svg viewBox="0 0 190 126" fill="none">
          <rect x="28" y="24" width="132" height="82" rx="13" fill="#fff" stroke="#27252F" strokeWidth="2.2" />
          <rect x="46" y="43" width="34" height="25" rx="5" fill="#F9D5C4" stroke="#27252F" strokeWidth="2" />
          <rect x="106" y="43" width="36" height="25" rx="5" fill="#DAD5FC" stroke="#27252F" strokeWidth="2" />
          <path d="M80 55h25M63 70v16h61V70" stroke="#27252F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M87 82v8m14-8v8" stroke="#27252F" strokeWidth="2" strokeLinecap="round" />
          <path d="M61 96h66" stroke="#A7A1B4" strokeWidth="2" strokeLinecap="round" />
          <path d="m154 18 2.2 5.8L162 26l-5.8 2.2L154 34l-2.2-5.8L146 26l5.8-2.2Z" fill="#F4B942" stroke="#27252F" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      </div>
      <span className="hero-annotation hero-annotation-one">idea →</span>
      <span className="hero-annotation hero-annotation-two">✦</span>
    </div>
  );
}

function relativeDate(date: string) {
  const value = new Date(date);
  if (Number.isNaN(value.getTime())) return "just now";
  const elapsed = Math.max(0, Date.now() - value.getTime());
  if (elapsed < 60_000) return "just now";
  if (elapsed < 3_600_000) return `${Math.floor(elapsed / 60_000)}m ago`;
  if (elapsed < 86_400_000) return `${Math.floor(elapsed / 3_600_000)}h ago`;
  if (elapsed < 604_800_000) return `${Math.floor(elapsed / 86_400_000)}d ago`;
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(value);
}

function SceneThumbnail({ canvas }: { canvas: CanvasSummary }) {
  const elements = canvas.preview ?? [];
  const hash = canvas.id.split("").reduce((sum, character) => sum + character.charCodeAt(0), 0);
  const tone = hash % 4;

  if (!elements.length) {
    return (
      <div className={`scene-thumbnail scene-thumbnail-empty tone-${tone}`} aria-label="Empty canvas preview">
        <div className="thumbnail-empty-art">
          <span className="thumbnail-empty-sun" />
          <span className="thumbnail-empty-paper"><i /><i /><i /></span>
          <span className="thumbnail-empty-star">✳</span>
        </div>
        <span className="thumbnail-empty-label">A fresh page</span>
      </div>
    );
  }

  const edges = elements.map((element) => ({
    left: Math.min(element.x, element.x + element.width),
    top: Math.min(element.y, element.y + element.height),
    right: Math.max(element.x, element.x + element.width),
    bottom: Math.max(element.y, element.y + element.height),
  }));
  const minX = Math.min(...edges.map((edge) => edge.left));
  const minY = Math.min(...edges.map((edge) => edge.top));
  const maxX = Math.max(...edges.map((edge) => edge.right));
  const maxY = Math.max(...edges.map((edge) => edge.bottom));
  const width = Math.max(1, maxX - minX);
  const height = Math.max(1, maxY - minY);
  const padding = Math.max(width, height) * 0.12 + 16;
  const bounds = { x: minX - padding, y: minY - padding, width: width + padding * 2, height: height + padding * 2 };

  return (
    <div className={`scene-thumbnail tone-${tone}`} aria-label={`${canvas.elementCount} drawing elements`}>
      <svg viewBox={`${bounds.x} ${bounds.y} ${bounds.width} ${bounds.height}`} preserveAspectRatio="xMidYMid meet" role="img">
        <title>{canvas.title} preview</title>
        {elements.map((element, index) => <PreviewShape element={element} index={index} key={`${element.type}-${index}`} />)}
      </svg>
    </div>
  );
}

function PreviewShape({ element, index }: { element: CanvasPreviewElement; index: number }) {
  const { type, x, y, width, height } = element;
  const stroke = element.strokeColor || "#39363f";
  const fill = element.backgroundColor && element.backgroundColor !== "transparent" ? element.backgroundColor : "transparent";
  const common = { stroke, strokeWidth: Math.max(1, element.strokeWidth) * 0.85, opacity: Math.max(0.25, element.opacity / 100), strokeLinejoin: "round" as const };

  if (type === "text") {
    const lines = (element.text || "").split("\n").slice(0, 3);
    return (
      <text key={index} x={x} y={y + (element.fontSize || 20)} fill={stroke} fontFamily="Inter, ui-sans-serif, system-ui, sans-serif" fontSize={element.fontSize || 20} opacity={common.opacity}>
        {lines.map((line, lineIndex) => <tspan key={lineIndex} x={x} dy={lineIndex === 0 ? 0 : (element.fontSize || 20) * 1.2}>{line}</tspan>)}
      </text>
    );
  }

  if (["line", "arrow", "freedraw"].includes(type)) {
    const points = element.points?.length
      ? element.points.map(([pointX, pointY]) => `${x + pointX},${y + pointY}`).join(" ")
      : `${x},${y} ${x + width},${y + height}`;
    return <polyline key={index} points={points} fill="none" {...common} strokeLinecap="round" />;
  }

  if (type === "diamond") {
    return <polygon key={index} points={`${x + width / 2},${y} ${x + width},${y + height / 2} ${x + width / 2},${y + height} ${x},${y + height / 2}`} fill={fill} {...common} />;
  }

  if (type === "ellipse") {
    return <ellipse key={index} cx={x + width / 2} cy={y + height / 2} rx={Math.max(1, Math.abs(width / 2))} ry={Math.max(1, Math.abs(height / 2))} fill={fill} {...common} />;
  }

  if (type === "image") {
    return <g key={index} {...common}><rect x={x} y={y} width={Math.max(width, 12)} height={Math.max(height, 12)} rx="5" fill="#e7e5f5" /><path d={`M${x + width * 0.18} ${y + height * 0.76}l${width * 0.25} ${-height * 0.28}  ${width * 0.18} ${height * 0.17} ${width * 0.13} ${-height * 0.12} ${width * 0.16} ${height * 0.23}Z`} fill="#a19be2" stroke="none" /><circle cx={x + width * 0.73} cy={y + height * 0.29} r={Math.max(2, width * 0.055)} fill="#f4bc71" stroke="none" /></g>;
  }

  const corner = type === "frame" ? 1 : 6;
  return <rect key={index} x={x} y={y} width={Math.max(width, 1)} height={Math.max(height, 1)} rx={corner} fill={fill} {...common} />;
}

function CanvasCard({
  canvas,
  onStar,
  onDuplicate,
  onRename,
  onDelete,
  busy,
}: {
  canvas: CanvasSummary;
  onStar: () => void;
  onDuplicate: () => void;
  onRename: () => void;
  onDelete: () => void;
  busy: boolean;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const closeMenu = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    window.addEventListener("mousedown", closeMenu);
    return () => window.removeEventListener("mousedown", closeMenu);
  }, [menuOpen]);

  const runMenuAction = (action: () => void) => {
    setMenuOpen(false);
    action();
  };

  return (
    <article className={`canvas-card${busy ? " canvas-card-busy" : ""}`}>
      <Link className="canvas-card-preview-link" href={`/canvas/${canvas.id}`} aria-label={`Open ${canvas.title}`}>
        <SceneThumbnail canvas={canvas} />
        <span className="canvas-open-hint"><Icon name="arrow-up-right" size={15} /></span>
      </Link>
      <div className="canvas-card-body">
        <div className="canvas-card-copy">
          <Link className="canvas-card-title" href={`/canvas/${canvas.id}`} title={canvas.title}>{canvas.title}</Link>
          <p>{canvas.elementCount === 1 ? "1 element" : `${canvas.elementCount} elements`}<span className="card-meta-dot">·</span>Edited {relativeDate(canvas.updatedAt)}</p>
        </div>
        <div className="canvas-card-actions">
          <button
            type="button"
            className={`icon-button card-star-button${canvas.isStarred ? " is-starred" : ""}`}
            onClick={onStar}
            aria-label={canvas.isStarred ? "Remove from starred" : "Add to starred"}
            title={canvas.isStarred ? "Remove from starred" : "Add to starred"}
          >
            <Icon name="star" size={17} filled={canvas.isStarred} />
          </button>
          <div className="canvas-menu-wrap" ref={menuRef}>
            <button type="button" className="icon-button" aria-label="Canvas actions" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>
              <Icon name="dots" size={19} />
            </button>
            {menuOpen && (
              <div className="canvas-menu" role="menu">
                <button type="button" role="menuitem" onClick={() => runMenuAction(onRename)}><Icon name="edit" size={16} />Rename</button>
                <button type="button" role="menuitem" onClick={() => runMenuAction(onDuplicate)}><Icon name="copy" size={16} />Make a copy</button>
                <span className="canvas-menu-divider" />
                <button type="button" role="menuitem" className="menu-danger" onClick={() => runMenuAction(onDelete)}><Icon name="trash" size={16} />Delete canvas</button>
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

function formatApiError(data: unknown, fallback: string) {
  if (typeof data === "object" && data !== null && "error" in data && typeof data.error === "string") return data.error;
  return fallback;
}

export default function Dashboard() {
  const router = useRouter();
  const [canvases, setCanvases] = useState<CanvasSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "starred">("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("recent");
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const importRef = useRef<HTMLInputElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const createCanvasShortcutRef = useRef<() => void>(() => undefined);

  const loadCanvases = useCallback(async () => {
    setError("");
    try {
      const response = await fetch("/api/canvases", { cache: "no-store" });
      const data: unknown = await response.json();
      if (!response.ok) throw new Error(formatApiError(data, "Your canvas library could not be loaded."));
      if (typeof data === "object" && data !== null && "canvases" in data && Array.isArray(data.canvases)) {
        setCanvases(data.canvases as CanvasSummary[]);
      } else {
        setCanvases([]);
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Your canvas library could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadCanvases(); }, [loadCanvases]);

  const createCanvas = async (title = "Untitled canvas", scene?: CanvasScene) => {
    setCreating(true);
    setError("");
    try {
      const response = await fetch("/api/canvases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, scene }),
      });
      const data: unknown = await response.json();
      if (!response.ok || typeof data !== "object" || data === null || !("canvas" in data) || typeof data.canvas !== "object" || data.canvas === null || !("id" in data.canvas)) {
        throw new Error(formatApiError(data, "This canvas could not be created."));
      }
      router.push(`/canvas/${String(data.canvas.id)}`);
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "This canvas could not be created.");
      setCreating(false);
    }
  };

  createCanvasShortcutRef.current = () => { void createCanvas(); };

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const target = event.target;
      const typing = target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));
      if (typing) return;
      if (event.key === "/") {
        event.preventDefault();
        searchRef.current?.focus();
      } else if (event.key.toLowerCase() === "n") {
        event.preventDefault();
        createCanvasShortcutRef.current();
      }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  const filteredCanvases = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    const matches = canvases.filter((canvas) => {
      if (filter === "starred" && !canvas.isStarred) return false;
      return !normalizedQuery || canvas.title.toLocaleLowerCase().includes(normalizedQuery);
    });
    if (sort === "name") return matches.sort((a, b) => a.title.localeCompare(b.title));
    if (sort === "oldest") return matches.sort((a, b) => +new Date(a.createdAt) - +new Date(b.createdAt));
    return matches.sort((a, b) => +new Date(b.updatedAt) - +new Date(a.updatedAt));
  }, [canvases, filter, query, sort]);

  const patchCanvas = async (id: string, changes: Record<string, unknown>) => {
    setBusyId(id);
    setError("");
    try {
      const response = await fetch(`/api/canvases/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(changes),
      });
      const data: unknown = await response.json();
      if (!response.ok) throw new Error(formatApiError(data, "That canvas could not be updated."));
      await loadCanvases();
    } catch (patchError) {
      setError(patchError instanceof Error ? patchError.message : "That canvas could not be updated.");
    } finally {
      setBusyId(null);
    }
  };

  const duplicateCanvas = async (canvas: CanvasSummary) => {
    setBusyId(canvas.id);
    setError("");
    try {
      const detailResponse = await fetch(`/api/canvases/${canvas.id}`, { cache: "no-store" });
      const detail: unknown = await detailResponse.json();
      if (!detailResponse.ok || typeof detail !== "object" || detail === null || !("canvas" in detail) || typeof detail.canvas !== "object" || detail.canvas === null || !("scene" in detail.canvas)) {
        throw new Error(formatApiError(detail, "This canvas could not be copied."));
      }
      const response = await fetch("/api/canvases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: `${canvas.title} copy`, scene: detail.canvas.scene }),
      });
      const data: unknown = await response.json();
      if (!response.ok || typeof data !== "object" || data === null || !("canvas" in data) || typeof data.canvas !== "object" || data.canvas === null || !("id" in data.canvas)) {
        throw new Error(formatApiError(data, "This canvas could not be copied."));
      }
      await loadCanvases();
      setNotice("Canvas copied");
      window.setTimeout(() => setNotice(""), 2400);
    } catch (copyError) {
      setError(copyError instanceof Error ? copyError.message : "This canvas could not be copied.");
    } finally {
      setBusyId(null);
    }
  };

  const renameCanvas = async (canvas: CanvasSummary) => {
    const name = window.prompt("Give this canvas a new name", canvas.title);
    if (name === null || !name.trim() || name.trim() === canvas.title) return;
    await patchCanvas(canvas.id, { title: name.trim() });
  };

  const deleteCanvas = async (canvas: CanvasSummary) => {
    if (!window.confirm(`Delete “${canvas.title}”? This cannot be undone.`)) return;
    setBusyId(canvas.id);
    setError("");
    try {
      const response = await fetch(`/api/canvases/${canvas.id}`, { method: "DELETE" });
      const data: unknown = await response.json();
      if (!response.ok) throw new Error(formatApiError(data, "This canvas could not be deleted."));
      setCanvases((current) => current.filter((item) => item.id !== canvas.id));
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "This canvas could not be deleted.");
    } finally {
      setBusyId(null);
    }
  };

  const importCanvas = async (file?: File) => {
    if (!file) return;
    setError("");
    try {
      const parsed: unknown = JSON.parse(await file.text());
      if (typeof parsed !== "object" || parsed === null || !("elements" in parsed) || !Array.isArray(parsed.elements)) {
        throw new Error("That file does not look like an Excalidraw canvas.");
      }
      const importedScene = parsed as CanvasScene;
      const title = file.name.replace(/\.(excalidraw|json)$/i, "").trim() || "Imported canvas";
      await createCanvas(title, importedScene);
    } catch (importError) {
      setCreating(false);
      setError(importError instanceof Error ? importError.message : "That file could not be imported.");
    } finally {
      if (importRef.current) importRef.current.value = "";
    }
  };

  const starredCount = canvases.filter((canvas) => canvas.isStarred).length;

  return (
    <div className="library-layout">
      <aside className="library-sidebar">
        <Link className="brand-lockup" href="/" aria-label="Sketchbook home">
          <BrandMark />
          <span>sketchbook<span className="brand-period">.</span></span>
        </Link>

        <button className="sidebar-new-button" type="button" onClick={() => void createCanvas()} disabled={creating}>
          <Icon name="plus" size={18} /> <span>{creating ? "Making a canvas…" : "New canvas"}</span>
          <kbd>N</kbd>
        </button>

        <div className="sidebar-section-label">YOUR SPACE</div>
        <nav className="library-nav" aria-label="Canvas views">
          <button type="button" className={`library-nav-item${filter === "all" ? " nav-item-active" : ""}`} onClick={() => setFilter("all")}>
            <Icon name="grid" size={17} /><span>All canvases</span><span className="nav-count">{canvases.length}</span>
          </button>
          <button type="button" className={`library-nav-item${filter === "starred" ? " nav-item-active" : ""}`} onClick={() => setFilter("starred")}>
            <Icon name="star" size={17} /><span>Starred</span><span className="nav-count">{starredCount}</span>
          </button>
        </nav>

        <div className="sidebar-spacer" />
        <div className="sidebar-local-card">
          <div className="local-card-icon"><Icon name="sparkle" size={17} /></div>
          <div><strong>Your space, your ideas.</strong><p>Saved online.<br />Visible to you and people you share with.</p></div>
          <span className="local-status-dot" aria-label="Local workspace is ready" />
        </div>
        <div className="sidebar-version"><span className="sidebar-version-dot" />Team workspace <span>·</span> ready</div>
      </aside>

      <main className="library-main">
        <header className="library-topbar">
          <div className="breadcrumb"><span>Workspace</span><span className="breadcrumb-slash">/</span><strong>My canvases</strong></div>
          <div className="topbar-actions"><span className="local-chip"><span />TEAM WORKSPACE</span><button className="topbar-new-button" type="button" onClick={() => void createCanvas()} disabled={creating}><Icon name="plus" size={17} />New canvas</button></div>
        </header>

        <section className="library-content">
          <section className="welcome-banner">
            <div className="welcome-copy">
              <span className="eyebrow"><Icon name="sparkle" size={14} /> YOUR PERSONAL WHITEBOARD</span>
              <h1>Every idea deserves<br />its own canvas<span>.</span></h1>
              <p>Sketch it out, map it through, or just see where it goes. Make as many spaces as you need — they stay right here on your computer.</p>
              <div className="welcome-actions">
                <button className="primary-button" type="button" onClick={() => void createCanvas()} disabled={creating}><Icon name="plus" size={18} />{creating ? "Creating…" : "Start a new canvas"}<span className="button-arrow">↗</span></button>
                <button className="quiet-button" type="button" onClick={() => importRef.current?.click()}><Icon name="import" size={16} />Import a drawing</button>
              </div>
            </div>
            <HeroArtwork />
            <div className="banner-scribble banner-scribble-one" aria-hidden="true">✳</div>
            <div className="banner-scribble banner-scribble-two" aria-hidden="true">· · ·</div>
          </section>

          <div className="library-section-heading">
            <div>
              <div className="section-title-row"><h2>{filter === "starred" ? "Starred canvases" : "Your canvases"}</h2><span className="result-count">{filter === "starred" ? starredCount : canvases.length}</span></div>
              <p>{filter === "starred" ? "The ones you want close at hand." : "A separate space for every train of thought."}</p>
            </div>
            <button className="import-text-button" type="button" onClick={() => importRef.current?.click()}><Icon name="import" size={16} />Import .excalidraw</button>
          </div>

          <div className="library-toolbar">
            <label className="search-field">
              <Icon name="search" size={17} />
              <input ref={searchRef} type="search" placeholder="Find a canvas…" value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Search canvases" />
              {query && <button type="button" aria-label="Clear search" onClick={() => setQuery("")}><Icon name="close" size={15} /></button>}
              {!query && <kbd>/</kbd>}
            </label>
            <div className="sort-control"><Icon name="clock" size={16} /><label htmlFor="sort-canvases">Sort</label><select id="sort-canvases" value={sort} onChange={(event) => setSort(event.target.value)}><option value="recent">Recently edited</option><option value="oldest">Oldest first</option><option value="name">Name A–Z</option></select><Icon name="chevron-down" size={14} /></div>
          </div>

          {error && <div className="inline-alert" role="alert"><Icon name="close" size={17} /><span>{error}</span><button type="button" onClick={() => setError("")} aria-label="Dismiss"><Icon name="close" size={15} /></button></div>}
          {notice && <div className="toast-notice" role="status"><Icon name="check" size={17} />{notice}</div>}

          {loading ? (
            <div className="canvas-grid canvas-grid-loading" aria-label="Loading canvases">{[0, 1, 2].map((item) => <div className="skeleton-card" key={item}><div /><span /><i /></div>)}</div>
          ) : filteredCanvases.length ? (
            <div className="canvas-grid">
              {filteredCanvases.map((canvas) => (
                <CanvasCard
                  key={canvas.id}
                  canvas={canvas}
                  busy={busyId === canvas.id}
                  onStar={() => void patchCanvas(canvas.id, { isStarred: !canvas.isStarred })}
                  onDuplicate={() => void duplicateCanvas(canvas)}
                  onRename={() => void renameCanvas(canvas)}
                  onDelete={() => void deleteCanvas(canvas)}
                />
              ))}
            </div>
          ) : (
            <div className="library-empty-state">
              <div className="empty-state-illustration"><div className="empty-state-card"><span /><span /><span /></div><span className="empty-state-spark">✳</span></div>
              <h3>{query ? "No canvases found" : filter === "starred" ? "Nothing starred yet" : "Your first canvas is waiting"}</h3>
              <p>{query ? "Try a different name or clear your search." : filter === "starred" ? "Tap the star on a canvas to keep it close." : "Start with a blank page, or bring in an existing Excalidraw drawing."}</p>
              {query ? <button className="quiet-button" type="button" onClick={() => setQuery("")}>Clear search</button> : filter === "starred" ? <button className="quiet-button" type="button" onClick={() => setFilter("all")}>See all canvases</button> : <button className="primary-button empty-create-button" type="button" onClick={() => void createCanvas()} disabled={creating}><Icon name="plus" size={18} />Create your first canvas</button>}
            </div>
          )}

          <footer className="library-footer"><span>Made for thinking out loud.</span><span><span className="footer-lock">◈</span> Everything stays on your machine</span></footer>
        </section>
        <input ref={importRef} className="visually-hidden" type="file" accept=".excalidraw,.json,application/json" onChange={(event) => void importCanvas(event.target.files?.[0])} />
      </main>
    </div>
  );
}
