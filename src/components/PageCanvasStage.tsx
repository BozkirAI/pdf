import type { JSX } from "preact";
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import type {
  AnnotationKind,
  IdCardConfig,
  NUpConfig,
  PageAnnotation,
  PageNumberingConfig,
  RedactionBox,
  SourceDocument,
  WatermarkConfig,
  WorkbenchTool,
  WorkspacePage,
} from "../types/pdf";
import {
  computeIdCardA4Layout,
  computeNUpLayout,
  formatPageNumberLabel,
} from "../lib/layoutMath";
import { renderWorkspacePageToCanvas } from "../lib/pdfRenderer";
import {
  IconChevronLeft,
  IconChevronRight,
  IconMinus,
  IconPlus,
  IconRotateCw,
  IconShieldCheck,
  IconX,
} from "./Icons";

export type DrawToolMode =
  | "select"
  | "text"
  | "date"
  | "check"
  | "highlight"
  | "rect"
  | "arrow"
  | "redact";

interface PageCanvasStageProps {
  tool: WorkbenchTool;
  printSubMode: "nup" | "idcard";
  pages: WorkspacePage[];
  activePageIndex: number;
  sources: Map<string, SourceDocument>;
  zoom: number;
  drawMode: DrawToolMode;
  drawColor: string;
  drawFontSize: number;
  numbering: PageNumberingConfig;
  watermark: WatermarkConfig;
  nupConfig: NUpConfig;
  idCardConfig: IdCardConfig;
  laserScanActive: boolean;
  lowRam: boolean;
  onZoomChange: (nextZoom: number) => void;
  onSelectPageIndex: (idx: number) => void;
  onRotateActive: () => void;
  onAddAnnotation: (ann: PageAnnotation) => void;
  onUpdateAnnotation: (annId: string, patch: Partial<PageAnnotation>) => void;
  onDeleteAnnotation: (annId: string) => void;
  onAddRedaction: (box: RedactionBox) => void;
  onDeleteRedaction: (boxId: string) => void;
}

export function PageCanvasStage({
  tool,
  printSubMode,
  pages,
  activePageIndex,
  sources,
  zoom,
  drawMode,
  drawColor,
  drawFontSize,
  numbering,
  watermark,
  nupConfig,
  idCardConfig,
  laserScanActive,
  lowRam,
  onZoomChange,
  onSelectPageIndex,
  onRotateActive,
  onAddAnnotation,
  onUpdateAnnotation,
  onDeleteAnnotation,
  onAddRedaction,
  onDeleteRedaction,
}: PageCanvasStageProps): JSX.Element {
  const activePage = pages[activePageIndex] ?? null;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageBoxRef = useRef<HTMLDivElement>(null);
  const [canvasDims, setCanvasDims] = useState({ width: 595, height: 842 });
  const [selectedAnnId, setSelectedAnnId] = useState<string | null>(null);

  // Spring rotation animation state
  const prevRotRef = useRef<number | null>(null);
  const prevPageIdRef = useRef<string | null>(null);
  const [rotSpringDeg, setRotSpringDeg] = useState(0);

  // Pointer draft state for drawing boxes / arrows / redactions
  const [draftBox, setDraftBox] = useState<{
    x0: number;
    y0: number;
    x1: number;
    y1: number;
  } | null>(null);

  // Dragging existing annotation
  const dragAnnRef = useRef<{
    id: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
  } | null>(null);

  // Detect rotation delta on same page to trigger spring-damped 90° animation
  useEffect(() => {
    if (!activePage) return;
    if (
      prevPageIdRef.current === activePage.id &&
      prevRotRef.current !== null &&
      prevRotRef.current !== activePage.rotation &&
      !lowRam
    ) {
      setRotSpringDeg(-88);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setRotSpringDeg(0);
        });
      });
    }
    prevPageIdRef.current = activePage.id;
    prevRotRef.current = activePage.rotation;
  }, [activePage?.id, activePage?.rotation, lowRam]);

  // Render active PDF page to high-DPI canvas
  useEffect(() => {
    if (!activePage || !canvasRef.current) return;
    if (tool === "print") return;

    let cancelled = false;
    const src = activePage.sourceId
      ? sources.get(activePage.sourceId)
      : undefined;

    renderWorkspacePageToCanvas(src, activePage, canvasRef.current, zoom)
      .then((dims) => {
        if (!cancelled) setCanvasDims(dims);
      })
      .catch(() => {
        // fallback silently
      });

    return () => {
      cancelled = true;
    };
  }, [
    activePage?.id,
    activePage?.rotation,
    activePage?.sourceId,
    activePage?.sourcePageIndex,
    activePage?.blankStyle,
    sources,
    zoom,
    tool,
  ]);

  const effectiveDrawMode: DrawToolMode =
    tool === "redact" ? "redact" : tool === "annotate" ? drawMode : "select";

  const getNormalizedPoint = (e: PointerEvent) => {
    const box = stageBoxRef.current?.getBoundingClientRect();
    if (!box || box.width === 0 || box.height === 0) return { x: 0, y: 0 };
    return {
      x: Math.max(0, Math.min(1, (e.clientX - box.left) / box.width)),
      y: Math.max(0, Math.min(1, (e.clientY - box.top) / box.height)),
    };
  };

  const handleStagePointerDown = (e: PointerEvent) => {
    if (!activePage) return;
    if ((e.target as HTMLElement).closest("[data-ann-item]")) return;

    setSelectedAnnId(null);
    const pt = getNormalizedPoint(e);

    if (effectiveDrawMode === "text" || effectiveDrawMode === "date" || effectiveDrawMode === "check") {
      const today = new Date().toLocaleDateString("tr-TR");
      const kind: AnnotationKind = effectiveDrawMode;
      const newAnn: PageAnnotation = {
        id: `ann-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        kind,
        x: Math.max(0.02, Math.min(0.75, pt.x)),
        y: Math.max(0.02, Math.min(0.9, pt.y)),
        width: kind === "check" ? 0.045 : kind === "date" ? 0.18 : 0.28,
        height: kind === "check" ? 0.035 : 0.045,
        text: kind === "date" ? today : kind === "text" ? "Türkçe not metni..." : undefined,
        fontSize: drawFontSize,
        color: drawColor,
        strokeWidth: 2.5,
      };
      onAddAnnotation(newAnn);
      setSelectedAnnId(newAnn.id);
      return;
    }

    if (
      effectiveDrawMode === "highlight" ||
      effectiveDrawMode === "rect" ||
      effectiveDrawMode === "arrow" ||
      effectiveDrawMode === "redact"
    ) {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      setDraftBox({ x0: pt.x, y0: pt.y, x1: pt.x, y1: pt.y });
    }
  };

  const handleStagePointerMove = (e: PointerEvent) => {
    if (dragAnnRef.current && stageBoxRef.current) {
      const rect = stageBoxRef.current.getBoundingClientRect();
      const dx = (e.clientX - dragAnnRef.current.startClientX) / Math.max(1, rect.width);
      const dy = (e.clientY - dragAnnRef.current.startClientY) / Math.max(1, rect.height);
      onUpdateAnnotation(dragAnnRef.current.id, {
        x: Math.max(0, Math.min(0.95, dragAnnRef.current.origX + dx)),
        y: Math.max(0, Math.min(0.95, dragAnnRef.current.origY + dy)),
      });
      return;
    }

    if (draftBox) {
      const pt = getNormalizedPoint(e);
      setDraftBox((prev) => (prev ? { ...prev, x1: pt.x, y1: pt.y } : null));
    }
  };

  const handleStagePointerUp = () => {
    if (dragAnnRef.current) {
      dragAnnRef.current = null;
      return;
    }
    if (!draftBox) return;

    const x = Math.min(draftBox.x0, draftBox.x1);
    const y = Math.min(draftBox.y0, draftBox.y1);
    const width = Math.abs(draftBox.x1 - draftBox.x0);
    const height = Math.abs(draftBox.y1 - draftBox.y0);

    if (width > 0.012 || height > 0.012) {
      if (effectiveDrawMode === "redact") {
        onAddRedaction({
          id: `red-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          x,
          y,
          width: Math.max(0.02, width),
          height: Math.max(0.015, height),
          sealed: false,
        });
      } else if (effectiveDrawMode === "arrow") {
        onAddAnnotation({
          id: `ann-${Date.now()}`,
          kind: "arrow",
          x: draftBox.x0,
          y: draftBox.y0,
          width: Math.max(0.01, width),
          height: Math.max(0.01, height),
          x2: draftBox.x1,
          y2: draftBox.y1,
          color: drawColor,
          strokeWidth: 2.4,
        });
      } else if (effectiveDrawMode === "highlight" || effectiveDrawMode === "rect") {
        onAddAnnotation({
          id: `ann-${Date.now()}`,
          kind: effectiveDrawMode,
          x,
          y,
          width: Math.max(0.02, width),
          height: Math.max(0.014, height),
          color: effectiveDrawMode === "highlight" ? "#facc15" : drawColor,
          opacity: effectiveDrawMode === "highlight" ? 0.38 : 1,
          strokeWidth: 2.2,
        });
      }
    }
    setDraftBox(null);
  };

  // --- PRINT MODE LIVE ANIMATED PREVIEW (N-Up or ID Card A4) ---
  const nupPreviewPlan = useMemo(() => {
    if (tool !== "print" || printSubMode !== "nup" || pages.length === 0) {
      return null;
    }
    return computeNUpLayout(
      pages.map((p) => {
        const rot90 = p.rotation === 90 || p.rotation === 270;
        return {
          widthPt: rot90 ? p.heightPt : p.widthPt,
          heightPt: rot90 ? p.widthPt : p.heightPt,
        };
      }),
      nupConfig
    );
  }, [tool, printSubMode, pages, nupConfig]);

  const idCardLayout = useMemo(
    () => computeIdCardA4Layout(idCardConfig.layout),
    [idCardConfig.layout]
  );

  if (tool === "print") {
    return (
      <section
        aria-label="Baskı ve kimlik A4 canlı önizleme"
        class="flex h-full flex-col overflow-hidden"
        style={{ backgroundColor: "var(--surface-subtle)" }}
      >
        <div
          class="flex items-center justify-between border-b px-4 py-2 text-xs"
          style={{
            borderColor: "var(--border-hairline)",
            backgroundColor: "var(--surface-page)",
          }}
        >
          <span class="font-semibold">
            {printSubMode === "nup"
              ? `Fotokopi Tasarruf Önizlemesi (${nupConfig.pagesPerSheet}-Up A4)`
              : "Resmi Evrak Kimlik Kartı A4 Önizlemesi (ISO 85,6 × 53,98 mm)"}
          </span>
          <span class="font-mono-code" style={{ color: "var(--ink-muted)" }}>
            {printSubMode === "nup" && nupPreviewPlan
              ? `${pages.length} sayfa → ${nupPreviewPlan.sheetCount} A4 yaprağı`
              : "1:1 Gerçek Fiziksel Ölçek"}
          </span>
        </div>

        <div class="flex flex-1 items-center justify-center overflow-auto p-6 thin-scroll">
          {printSubMode === "nup" ? (
            nupPreviewPlan ? (
              <div
                key={`nup-${nupConfig.pagesPerSheet}-${nupConfig.orientation}-${nupConfig.marginMm}-${nupConfig.gapMm}`}
                class="relative rounded-lg border bg-white shadow-xl"
                style={{
                  width: `${Math.round(nupPreviewPlan.sheetWidthPt * 0.68)}px`,
                  height: `${Math.round(nupPreviewPlan.sheetHeightPt * 0.68)}px`,
                  borderColor: "var(--border-hairline)",
                }}
              >
                {nupPreviewPlan.slots
                  .filter((s) => s.sheetIndex === 0)
                  .map((slot, i) => {
                    const leftPct = (slot.draw.x / nupPreviewPlan.sheetWidthPt) * 100;
                    const topPct =
                      ((nupPreviewPlan.sheetHeightPt - slot.draw.y - slot.draw.height) /
                        nupPreviewPlan.sheetHeightPt) *
                      100;
                    const wPct = (slot.draw.width / nupPreviewPlan.sheetWidthPt) * 100;
                    const hPct = (slot.draw.height / nupPreviewPlan.sheetHeightPt) * 100;
                    const pg = pages[slot.sourceIndex];

                    return (
                      <div
                        key={slot.sourceIndex}
                        class="nup-slot-animate absolute flex flex-col items-center justify-center rounded border bg-neutral-50 p-2 text-center text-neutral-800"
                        style={{
                          ["--slot-i" as string]: i,
                          left: `${leftPct}%`,
                          top: `${topPct}%`,
                          width: `${wPct}%`,
                          height: `${hPct}%`,
                          borderColor: nupConfig.drawBorders ? "#525252" : "#e5e5e5",
                          borderStyle: nupConfig.drawBorders ? "solid" : "dashed",
                        }}
                      >
                        <span class="font-mono-code rounded bg-black px-2 py-0.5 text-xs font-bold text-white">
                          Sayfa {slot.sourceIndex + 1}
                        </span>
                        <span class="mt-1.5 max-w-full truncate text-[11px] text-neutral-500">
                          {pg?.sourceName ?? "Belge"}
                        </span>
                      </div>
                    );
                  })}
              </div>
            ) : (
              <div class="panel-frame max-w-md p-6 text-center text-sm" style={{ color: "var(--ink-secondary)" }}>
                N-Up fotokopi tasarruf çıktısı için soldan PDF yükle veya örnek belgeyi aç.
              </div>
            )
          ) : (
            /* ISO ID-1 Card A4 Preview */
            <div
              key={`idcard-${idCardConfig.layout}`}
              class="relative rounded-lg border bg-white shadow-xl"
              style={{
                width: `${Math.round(idCardLayout.sheetWidthPt * 0.65)}px`,
                height: `${Math.round(idCardLayout.sheetHeightPt * 0.65)}px`,
                borderColor: "var(--border-hairline)",
              }}
            >
              {idCardConfig.labelText.trim() && (
                <div class="absolute left-[9.5%] top-[5%] text-xs font-semibold text-neutral-700">
                  {idCardConfig.labelText}
                </div>
              )}

              {(
                [
                  {
                    key: "front",
                    rect: idCardLayout.front,
                    img: idCardConfig.frontDataUrl,
                    label: "Ön Yüz (85,6 × 53,98 mm)",
                    idx: 0,
                  },
                  {
                    key: "back",
                    rect: idCardLayout.back,
                    img: idCardConfig.backDataUrl,
                    label: "Arka Yüz (85,6 × 53,98 mm)",
                    idx: 1,
                  },
                ] as const
              ).map((slot) => {
                const leftPct = (slot.rect.x / idCardLayout.sheetWidthPt) * 100;
                const topPct =
                  ((idCardLayout.sheetHeightPt - slot.rect.y - slot.rect.height) /
                    idCardLayout.sheetHeightPt) *
                  100;
                const wPct = (slot.rect.width / idCardLayout.sheetWidthPt) * 100;
                const hPct = (slot.rect.height / idCardLayout.sheetHeightPt) * 100;

                return (
                  <div
                    key={slot.key}
                    class="nup-slot-animate absolute flex items-center justify-center overflow-hidden rounded border bg-neutral-50 text-neutral-500"
                    style={{
                      ["--slot-i" as string]: slot.idx,
                      left: `${leftPct}%`,
                      top: `${topPct}%`,
                      width: `${wPct}%`,
                      height: `${hPct}%`,
                      borderColor: idCardConfig.drawCutMarks ? "#404040" : "#d4d4d4",
                      borderStyle: slot.img ? "solid" : "dashed",
                    }}
                  >
                    {slot.img ? (
                      <img
                        src={slot.img}
                        alt={slot.label}
                        class="h-full w-full object-contain"
                      />
                    ) : (
                      <span class="px-2 text-center text-[11px] font-medium">
                        {slot.label}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Canlı PDF sayfa tuvali"
      class="flex h-full flex-col overflow-hidden"
      style={{ backgroundColor: "var(--surface-subtle)" }}
    >
      {/* Canvas Zoom & Navigation Bar */}
      <div
        class="flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2 text-xs"
        style={{
          borderColor: "var(--border-hairline)",
          backgroundColor: "var(--surface-page)",
        }}
      >
        <div class="flex items-center gap-1.5">
          <button
            type="button"
            disabled={activePageIndex <= 0}
            onClick={() => onSelectPageIndex(activePageIndex - 1)}
            aria-label="Önceki sayfa"
            class="pressable btn-subtle flex h-7 w-7 items-center justify-center"
          >
            <IconChevronLeft size={14} />
          </button>
          <span class="font-mono-code min-w-[68px] text-center font-semibold tabular-nums">
            {pages.length > 0 ? `${activePageIndex + 1} / ${pages.length}` : "0 / 0"}
          </span>
          <button
            type="button"
            disabled={activePageIndex >= pages.length - 1}
            onClick={() => onSelectPageIndex(activePageIndex + 1)}
            aria-label="Sonraki sayfa"
            class="pressable btn-subtle flex h-7 w-7 items-center justify-center"
          >
            <IconChevronRight size={14} />
          </button>
        </div>

        <div class="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onZoomChange(Math.max(0.5, Number((zoom - 0.15).toFixed(2))))}
            aria-label="Uzaklaştır"
            class="pressable btn-subtle flex h-7 w-7 items-center justify-center"
          >
            <IconMinus size={14} />
          </button>
          <button
            type="button"
            onClick={() => onZoomChange(1)}
            class="pressable btn-subtle font-mono-code px-2 py-1 text-[11px] font-semibold tabular-nums"
            title="Yakınlaştırmayı %100 yap"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            onClick={() => onZoomChange(Math.min(2.2, Number((zoom + 0.15).toFixed(2))))}
            aria-label="Yakınlaştır"
            class="pressable btn-subtle flex h-7 w-7 items-center justify-center"
          >
            <IconPlus size={14} />
          </button>
          {activePage && (
            <button
              type="button"
              onClick={onRotateActive}
              aria-label="Aktif sayfayı 90 derece döndür"
              class="pressable btn-subtle ms-1 inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold"
            >
              <IconRotateCw size={13} />
              <span class="hidden sm:inline">90°</span>
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Stage */}
      <div class="flex flex-1 items-start justify-center overflow-auto p-5 thin-scroll sm:p-8">
        {!activePage ? (
          <div class="panel-frame my-auto max-w-md p-6 text-center text-sm" style={{ color: "var(--ink-secondary)" }}>
            Görüntülenecek sayfa yok. Soldaki panelden PDF/görsel ekle veya yeni boş sayfa oluştur.
          </div>
        ) : (
          <div
            ref={stageBoxRef}
            onPointerDown={handleStagePointerDown}
            onPointerMove={handleStagePointerMove}
            onPointerUp={handleStagePointerUp}
            class={`canvas-rotate-spring relative select-none overflow-hidden rounded-sm bg-white shadow-xl ${
              effectiveDrawMode === "select" ? "cursor-default" : "cursor-crosshair"
            }`}
            style={{
              width: `${canvasDims.width}px`,
              height: `${canvasDims.height}px`,
              transform: rotSpringDeg !== 0 ? `rotate(${rotSpringDeg}deg)` : undefined,
              outline: "1px solid var(--border-hairline)",
            }}
          >
            <canvas ref={canvasRef} class="block" />

            {/* Live Watermark Preview */}
            {watermark.enabled && watermark.text.trim() && (
              <div
                aria-hidden="true"
                class="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
              >
                <span
                  class="whitespace-nowrap font-extrabold tracking-widest"
                  style={{
                    color: watermark.color,
                    opacity: watermark.opacity,
                    fontSize: `${watermark.fontSize * zoom}px`,
                    transform: `rotate(${-watermark.angle}deg)`,
                  }}
                >
                  {watermark.text}
                </span>
              </div>
            )}

            {/* Live Page Numbering Preview */}
            {numbering.enabled && (
              <div
                aria-hidden="true"
                class="pointer-events-none absolute text-neutral-800"
                style={{
                  fontSize: `${numbering.fontSize * zoom}px`,
                  bottom: numbering.position.startsWith("bottom")
                    ? `${numbering.marginPt * zoom}px`
                    : undefined,
                  top: numbering.position.startsWith("top")
                    ? `${numbering.marginPt * zoom}px`
                    : undefined,
                  left: numbering.position.endsWith("left")
                    ? `${numbering.marginPt * zoom}px`
                    : numbering.position.endsWith("center")
                      ? "50%"
                      : undefined,
                  right: numbering.position.endsWith("right")
                    ? `${numbering.marginPt * zoom}px`
                    : undefined,
                  transform: numbering.position.endsWith("center")
                    ? "translateX(-50%)"
                    : undefined,
                }}
              >
                {formatPageNumberLabel(activePageIndex, pages.length, numbering)}
              </div>
            )}

            {/* Interactive Annotations Overlay */}
            {activePage.annotations.map((ann) => {
              const isSelected = selectedAnnId === ann.id;
              return (
                <div
                  key={ann.id}
                  data-ann-item
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setSelectedAnnId(ann.id);
                    if (ann.kind !== "arrow") {
                      dragAnnRef.current = {
                        id: ann.id,
                        startClientX: e.clientX,
                        startClientY: e.clientY,
                        origX: ann.x,
                        origY: ann.y,
                      };
                    }
                  }}
                  class="absolute"
                  style={{
                    left: `${ann.x * 100}%`,
                    top: `${ann.y * 100}%`,
                    width: ann.kind === "arrow" ? "100%" : `${ann.width * 100}%`,
                    height: ann.kind === "arrow" ? "100%" : `${ann.height * 100}%`,
                    inset: ann.kind === "arrow" ? 0 : undefined,
                    pointerEvents: ann.kind === "arrow" ? "none" : "auto",
                    cursor: "move",
                    outline: isSelected ? "1.5px dashed #000000" : "none",
                  }}
                >
                  {ann.kind === "highlight" && (
                    <div
                      class="h-full w-full"
                      style={{
                        backgroundColor: ann.color,
                        opacity: ann.opacity ?? 0.38,
                      }}
                    />
                  )}
                  {ann.kind === "rect" && (
                    <div
                      class="h-full w-full"
                      style={{
                        border: `${(ann.strokeWidth ?? 2) * zoom}px solid ${ann.color}`,
                      }}
                    />
                  )}
                  {ann.kind === "check" && (
                    <svg
                      viewBox="0 0 24 24"
                      class="h-full w-full"
                      fill="none"
                      stroke={ann.color}
                      stroke-width="3"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    >
                      <path d="M4 13 9.5 18.5 20 6" />
                    </svg>
                  )}
                  {(ann.kind === "text" || ann.kind === "date") && (
                    <textarea
                      value={ann.text ?? ""}
                      onInput={(e) =>
                        onUpdateAnnotation(ann.id, {
                          text: (e.currentTarget as HTMLTextAreaElement).value,
                        })
                      }
                      onPointerDown={(e) => e.stopPropagation()}
                      aria-label="PDF metin açıklaması"
                      rows={1}
                      class="h-full w-full resize-none bg-transparent p-0.5 leading-tight focus:bg-white/80 focus:outline-none"
                      style={{
                        color: ann.color,
                        fontSize: `${(ann.fontSize ?? 13) * zoom}px`,
                        fontWeight: ann.kind === "date" ? 700 : 500,
                      }}
                    />
                  )}
                  {(ann.kind === "signature" || ann.kind === "stamp") &&
                    ann.imageDataUrl && (
                      <img
                        src={ann.imageDataUrl}
                        alt={ann.kind === "signature" ? "El yazısı imza" : "Kurumsal kaşe"}
                        class="h-full w-full object-contain"
                        draggable={false}
                      />
                    )}
                  {ann.kind === "arrow" && (
                    <svg
                      viewBox="0 0 100 100"
                      preserveAspectRatio="none"
                      class="h-full w-full overflow-visible"
                    >
                      <line
                        x1={ann.x * 100}
                        y1={ann.y * 100}
                        x2={(ann.x2 ?? ann.x + ann.width) * 100}
                        y2={(ann.y2 ?? ann.y + ann.height) * 100}
                        stroke={ann.color}
                        stroke-width="0.6"
                      />
                    </svg>
                  )}

                  {isSelected && ann.kind !== "arrow" && (
                    <button
                      type="button"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={() => onDeleteAnnotation(ann.id)}
                      aria-label="Eklemeyi kaldır"
                      class="absolute -right-2.5 -top-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-black text-white shadow"
                    >
                      <IconX size={11} />
                    </button>
                  )}
                </div>
              );
            })}

            {/* True Redaction Boxes Overlay + Scanner Laser & Seal */}
            {activePage.redactions.map((box) => (
              <div
                key={box.id}
                data-ann-item
                class="group absolute overflow-hidden bg-black"
                style={{
                  left: `${box.x * 100}%`,
                  top: `${box.y * 100}%`,
                  width: `${box.width * 100}%`,
                  height: `${box.height * 100}%`,
                  border: box.sealed ? "1px solid #000000" : "1.5px dashed #ef4444",
                }}
              >
                {laserScanActive && <div class="redaction-laser-line" />}
                {box.sealed && (
                  <div class="redaction-sealed-badge flex h-full w-full items-center justify-center gap-1 px-1 text-[9px] font-bold tracking-wider text-white/80">
                    <IconShieldCheck size={10} />
                    <span>MÜHÜRLENDİ</span>
                  </div>
                )}
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => onDeleteRedaction(box.id)}
                  aria-label="Sansür kutusunu kaldır"
                  class="absolute right-0.5 top-0.5 hidden h-4 w-4 items-center justify-center rounded bg-white text-black group-hover:flex"
                >
                  <IconX size={10} />
                </button>
              </div>
            ))}

            {/* Active drag draft rectangle */}
            {draftBox && (
              <div
                aria-hidden="true"
                class="pointer-events-none absolute"
                style={{
                  left: `${Math.min(draftBox.x0, draftBox.x1) * 100}%`,
                  top: `${Math.min(draftBox.y0, draftBox.y1) * 100}%`,
                  width: `${Math.abs(draftBox.x1 - draftBox.x0) * 100}%`,
                  height: `${Math.abs(draftBox.y1 - draftBox.y0) * 100}%`,
                  backgroundColor:
                    effectiveDrawMode === "redact"
                      ? "rgba(0, 0, 0, 0.78)"
                      : effectiveDrawMode === "highlight"
                        ? "rgba(250, 204, 21, 0.35)"
                        : "transparent",
                  border:
                    effectiveDrawMode === "redact"
                      ? "1.5px dashed #ef4444"
                      : `1.5px dashed ${drawColor}`,
                }}
              />
            )}
          </div>
        )}
      </div>
    </section>
  );
}
