import type { JSX } from "preact";
import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import type { SourceDocument, WorkspacePage } from "../types/pdf";
import type { Locale } from "../lib/i18n";
import { WORKBENCH_STRINGS } from "../lib/i18nWorkbench";
import { renderThumbnailDataUrl } from "../lib/pdfRenderer";
import { IconPlus, IconRotateCw, IconShieldCheck, IconTrash, IconUpload } from "./Icons";

interface ThumbnailRailProps {
  locale: Locale;
  pages: WorkspacePage[];
  sources: Map<string, SourceDocument>;
  activePageId: string | null;
  lowRam: boolean;
  onSelectActive: (id: string) => void;
  onToggleCheck: (id: string) => void;
  onRotatePage: (id: string, delta?: 90 | 180 | 270) => void;
  onDeletePage: (id: string) => void;
  onReorder: (fromIndex: number, toIndex: number) => void;
  onAddFiles: () => void;
  onInsertBlank: () => void;
}

export function ThumbnailRail({
  locale,
  pages,
  sources,
  activePageId,
  lowRam,
  onSelectActive,
  onToggleCheck,
  onRotatePage,
  onDeletePage,
  onReorder,
  onAddFiles,
  onInsertBlank,
}: ThumbnailRailProps): JSX.Element {
  const t = WORKBENCH_STRINGS[locale];
  const [thumbMap, setThumbMap] = useState<Record<string, string>>({});
  const [dragFromIdx, setDragFromIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);

  const cardRefs = useRef<Map<string, HTMLElement>>(new Map());
  const prevRectsRef = useRef<Map<string, DOMRect>>(new Map());
  const shouldFlipRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      for (const p of pages) {
        const key = `${p.id}:${p.rotation}:${p.blankStyle ?? ""}`;
        if (thumbMap[key]) continue;
        try {
          const src = p.sourceId ? sources.get(p.sourceId) : undefined;
          const url = await renderThumbnailDataUrl(src, p, 148);
          if (!cancelled) {
            setThumbMap((prev) => ({ ...prev, [key]: url }));
          }
        } catch {
          // ignore individual render errors
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [pages, sources, thumbMap]);

  useLayoutEffect(() => {
    if (!shouldFlipRef.current || lowRam) {
      shouldFlipRef.current = false;
      return;
    }
    shouldFlipRef.current = false;

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const prevRects = prevRectsRef.current;
    const elementsToPlay: HTMLElement[] = [];
    const deltas = new Map<HTMLElement, number>();

    for (const [id, el] of cardRefs.current.entries()) {
      const first = prevRects.get(id);
      if (!first) continue;
      const last = el.getBoundingClientRect();
      const dy = first.top - last.top;
      if (Math.abs(dy) > 1) {
        deltas.set(el, dy);
        elementsToPlay.push(el);
      }
    }

    for (const [el, dy] of deltas.entries()) {
      el.style.transition = "none";
      el.style.transform = `translateY(${dy}px)`;
    }

    if (elementsToPlay.length > 0) {
      void document.body.offsetHeight;
      requestAnimationFrame(() => {
        for (const el of elementsToPlay) {
          el.style.transition = "transform 300ms var(--spring-tab)";
          el.style.transform = "";
        }
      });
    }
  }, [pages, lowRam]);

  const captureFirstRects = () => {
    const map = new Map<string, DOMRect>();
    for (const [id, el] of cardRefs.current.entries()) {
      map.set(id, el.getBoundingClientRect());
    }
    prevRectsRef.current = map;
    shouldFlipRef.current = true;
  };

  const commitReorder = (from: number, to: number) => {
    if (from === to || from < 0 || to < 0 || to >= pages.length) return;
    captureFirstRects();
    onReorder(from, to);
  };

  return (
    <aside
      aria-label={t.thumbAsideAria}
      class="flex h-full flex-col border-e"
      style={{
        borderColor: "var(--border-hairline)",
        backgroundColor: "var(--surface-page)",
      }}
    >
      <div
        class="flex flex-wrap items-center justify-between gap-1.5 border-b px-2.5 py-2"
        style={{ borderColor: "var(--border-hairline)" }}
      >
        <span class="whitespace-nowrap text-xs font-bold tracking-tight">
          {t.thumbHeader(pages.length)}
        </span>
        <div class="flex items-center gap-1">
          <button
            type="button"
            onClick={onAddFiles}
            class="pressable btn-subtle inline-flex items-center gap-1 px-1.5 py-1 text-[11px] font-semibold"
            title={t.thumbAddTitle}
          >
            <IconUpload size={11} />
            <span>{t.thumbAdd}</span>
          </button>
          <button
            type="button"
            onClick={onInsertBlank}
            class="pressable btn-subtle inline-flex items-center gap-1 px-1.5 py-1 text-[11px] font-semibold"
            title={t.thumbBlankTitle}
          >
            <IconPlus size={11} />
            <span>{t.thumbBlank}</span>
          </button>
        </div>
      </div>

      <div class="flex-1 space-y-2.5 overflow-y-auto p-2.5 thin-scroll">
        {pages.length === 0 ? (
          <div
            class="rounded-xl border border-dashed p-5 text-center text-xs"
            style={{
              borderColor: "var(--border-hairline)",
              color: "var(--ink-muted)",
            }}
          >
            {t.thumbEmpty}
          </div>
        ) : (
          pages.map((page, index) => {
            const isActive = page.id === activePageId;
            const thumbKey = `${page.id}:${page.rotation}:${page.blankStyle ?? ""}`;
            const thumbUrl = thumbMap[thumbKey];
            const isDraggingThis = dragFromIdx === index;
            const isDropTarget =
              dragOverIdx === index && dragFromIdx !== null && dragFromIdx !== index;

            return (
              <div
                key={page.id}
                ref={(el) => {
                  if (el) cardRefs.current.set(page.id, el);
                  else cardRefs.current.delete(page.id);
                }}
                draggable
                onDragStart={(e) => {
                  setDragFromIdx(index);
                  if (e.dataTransfer) {
                    e.dataTransfer.effectAllowed = "move";
                    e.dataTransfer.setData("text/plain", String(index));
                  }
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragFromIdx !== null && dragOverIdx !== index) {
                    setDragOverIdx(index);
                  }
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragFromIdx !== null && dragFromIdx !== index) {
                    commitReorder(dragFromIdx, index);
                  }
                  setDragFromIdx(null);
                  setDragOverIdx(null);
                }}
                onDragEnd={() => {
                  setDragFromIdx(null);
                  setDragOverIdx(null);
                }}
                style={{
                  ["--deal-i" as string]: index,
                  borderColor: isActive
                    ? "var(--border-strong)"
                    : isDropTarget
                      ? "var(--border-strong)"
                      : "var(--border-hairline)",
                  backgroundColor: isActive
                    ? "var(--surface-subtle)"
                    : "var(--surface-page)",
                }}
                class={`thumb-card thumb-deck-enter group relative rounded-xl border p-2 ${
                  isDraggingThis ? "thumb-dragging" : ""
                } ${isDropTarget ? "ring-2 ring-current" : ""}`}
              >
                <div class="mb-1.5 flex items-center justify-between gap-1">
                  <label class="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold">
                    <input
                      type="checkbox"
                      checked={page.selected}
                      onChange={() => onToggleCheck(page.id)}
                      aria-label={t.thumbSelectAria(index + 1)}
                      class="h-3.5 w-3.5 accent-current"
                    />
                    <span class="font-mono-code tabular-nums">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </label>

                  <div class="flex items-center gap-0.5">
                    {page.redactions.length > 0 && (
                      <span
                        title={t.thumbRedactionCountTitle(page.redactions.length)}
                        class="inline-flex items-center rounded px-1 py-0.5 text-[10px] font-bold"
                        style={{
                          backgroundColor: "var(--inv-bg)",
                          color: "var(--inv-ink)",
                        }}
                      >
                        <IconShieldCheck size={10} />
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => onRotatePage(page.id, 90)}
                      aria-label={t.thumbRotateAria(index + 1)}
                      class="rounded p-1 opacity-75 hover:opacity-100"
                      title={t.thumbRotateTitle}
                    >
                      <IconRotateCw size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeletePage(page.id)}
                      aria-label={t.thumbDeleteAria(index + 1)}
                      class="rounded p-1 opacity-75 hover:opacity-100"
                      title={t.thumbDeleteTitle}
                    >
                      <IconTrash size={12} />
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectActive(page.id)}
                  class="block w-full overflow-hidden rounded-lg border bg-white text-left"
                  style={{ borderColor: "var(--border-hairline)" }}
                  aria-current={isActive ? "page" : undefined}
                >
                  {thumbUrl ? (
                    <img
                      src={thumbUrl}
                      alt={t.thumbAlt(index + 1)}
                      class="mx-auto block max-h-40 w-full object-contain"
                      draggable={false}
                    />
                  ) : (
                    <div class="flex h-32 items-center justify-center text-[11px] text-neutral-400">
                      {t.thumbPreparing}
                    </div>
                  )}
                </button>

                <div
                  class="mt-1.5 flex items-center justify-between gap-1 text-[10px]"
                  style={{ color: "var(--ink-muted)" }}
                >
                  <span class="truncate" title={page.sourceName}>
                    {page.sourceName}
                  </span>
                  <div class="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => commitReorder(index, index - 1)}
                      aria-label={t.thumbMoveUpAria(index + 1)}
                      class="rounded border px-1 py-0.5 leading-none"
                      style={{ borderColor: "var(--border-hairline)" }}
                      title={t.thumbMoveUpTitle}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      disabled={index === pages.length - 1}
                      onClick={() => commitReorder(index, index + 1)}
                      aria-label={t.thumbMoveDownAria(index + 1)}
                      class="rounded border px-1 py-0.5 leading-none"
                      style={{ borderColor: "var(--border-hairline)" }}
                      title={t.thumbMoveDownTitle}
                    >
                      ↓
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}
