import type { JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import type { SavedSignatureItem } from "../types/pdf";
import type { Locale } from "../lib/i18n";
import { WORKBENCH_STRINGS } from "../lib/i18nWorkbench";
import { processImageFile } from "../lib/imageTools";
import { IconCheck, IconPenTool, IconStamp, IconTrash, IconUpload, IconX } from "./Icons";

interface SignaturePadModalProps {
  locale: Locale;
  isOpen: boolean;
  initialTab?: "signature" | "stamp";
  savedItems: SavedSignatureItem[];
  onClose: () => void;
  onSaveAndInsert: (item: SavedSignatureItem) => void;
  onInsertExisting: (item: SavedSignatureItem) => void;
  onDeleteSaved: (id: string) => void;
}

interface StrokePoint {
  x: number;
  y: number;
  t: number;
  w: number;
}

const INK_VALUES = ["#0f172a", "#1e3a8a", "#374151", "#991b1b"];

export function SignaturePadModal({
  locale,
  isOpen,
  initialTab = "signature",
  savedItems,
  onClose,
  onSaveAndInsert,
  onInsertExisting,
  onDeleteSaved,
}: SignaturePadModalProps): JSX.Element | null {
  const t = WORKBENCH_STRINGS[locale];
  const [tab, setTab] = useState<"signature" | "stamp">(initialTab);
  const [inkColor, setInkColor] = useState("#0f172a");
  const [baseThickness, setBaseThickness] = useState(3.2);
  const [name, setName] = useState(t.sigDefaultName);
  const [hasInk, setHasInk] = useState(false);
  const [stampPreview, setStampPreview] = useState<string | null>(null);
  const [stampName, setStampName] = useState(t.sigStampDefaultName);
  const [error, setError] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const pointsRef = useRef<StrokePoint[]>([]);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const stampInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setTab(initialTab);
    setName(t.sigDefaultName);
    setStampName(t.sigStampDefaultName);
  }, [initialTab, isOpen, t.sigDefaultName, t.sigStampDefaultName]);

  useEffect(() => {
    if (!isOpen) return;
    closeBtnRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || tab !== "signature") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = 540;
    const h = 200;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.scale(dpr, dpr);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
    }
    setHasInk(false);
  }, [isOpen, tab]);

  if (!isOpen) return null;

  const getCanvasPoint = (e: PointerEvent): { x: number; y: number } => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * 540,
      y: ((e.clientY - rect.top) / rect.height) * 200,
    };
  };

  const handlePointerDown = (e: PointerEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pt = getCanvasPoint(e);
    const now = performance.now();
    pointsRef.current = [{ x: pt.x, y: pt.y, t: now, w: baseThickness }];

    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = inkColor;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, baseThickness * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    setHasInk(true);
  };

  const handlePointerMove = (e: PointerEvent) => {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const pt = getCanvasPoint(e);
    const now = performance.now();
    const pts = pointsRef.current;
    const prev = pts[pts.length - 1];
    const dist = Math.hypot(pt.x - prev.x, pt.y - prev.y);
    if (dist < 1.2) return;

    const dt = Math.max(1, now - prev.t);
    const velocity = dist / dt;
    const targetW = Math.max(
      baseThickness * 0.42,
      Math.min(baseThickness * 1.45, baseThickness * (1.28 - velocity * 0.48))
    );
    const smoothW = prev.w * 0.65 + targetW * 0.35;
    const nextPt: StrokePoint = { x: pt.x, y: pt.y, t: now, w: smoothW };
    pts.push(nextPt);

    if (pts.length >= 3) {
      const p0 = pts[pts.length - 3];
      const p1 = pts[pts.length - 2];
      const p2 = pts[pts.length - 1];
      const mid1x = (p0.x + p1.x) / 2;
      const mid1y = (p0.y + p1.y) / 2;
      const mid2x = (p1.x + p2.x) / 2;
      const mid2y = (p1.y + p2.y) / 2;

      ctx.strokeStyle = inkColor;
      ctx.lineWidth = smoothW;
      ctx.beginPath();
      ctx.moveTo(mid1x, mid1y);
      ctx.quadraticCurveTo(p1.x, p1.y, mid2x, mid2y);
      ctx.stroke();
    } else {
      ctx.strokeStyle = inkColor;
      ctx.lineWidth = smoothW;
      ctx.beginPath();
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(nextPt.x, nextPt.y);
      ctx.stroke();
    }
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
    pointsRef.current = [];
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    setHasInk(false);
  };

  const trimSignatureCanvas = (): string | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    const { width, height } = canvas;
    const img = ctx.getImageData(0, 0, width, height);
    let minX = width;
    let minY = height;
    let maxX = 0;
    let maxY = 0;
    let found = false;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const a = img.data[(y * width + x) * 4 + 3];
        if (a > 12) {
          found = true;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (!found) return null;

    const pad = 16;
    const sx = Math.max(0, minX - pad);
    const sy = Math.max(0, minY - pad);
    const sw = Math.min(width - sx, maxX - minX + pad * 2);
    const sh = Math.min(height - sy, maxY - minY + pad * 2);

    const out = document.createElement("canvas");
    out.width = Math.max(1, sw);
    out.height = Math.max(1, sh);
    const octx = out.getContext("2d");
    if (!octx) return null;
    octx.drawImage(canvas, sx, sy, sw, sh, 0, 0, sw, sh);
    return out.toDataURL("image/png");
  };

  const handleConfirmSignature = () => {
    const dataUrl = trimSignatureCanvas();
    if (!dataUrl) {
      setError(t.sigErrDrawFirst);
      return;
    }
    setError(null);
    onSaveAndInsert({
      id: `sig-${Date.now()}`,
      kind: "signature",
      name: name.trim() || t.sigDefaultName,
      dataUrl,
      createdAt: Date.now(),
    });
    onClose();
  };

  const handleStampFile = async (e: Event) => {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    try {
      const processed = await processImageFile(file, { preserveAlpha: true });
      setStampPreview(processed.dataUrl);
      setStampName(file.name.replace(/\.[^.]+$/, "") || t.sigStampDefaultName);
      setError(null);
    } catch {
      setError(t.sigErrStampRead);
    }
    input.value = "";
  };

  const handleConfirmStamp = () => {
    if (!stampPreview) {
      setError(t.sigErrStampFirst);
      return;
    }
    onSaveAndInsert({
      id: `stmp-${Date.now()}`,
      kind: "stamp",
      name: stampName.trim() || t.sigStampDefaultName,
      dataUrl: stampPreview,
      createdAt: Date.now(),
    });
    onClose();
  };

  return (
    <div
      class="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: "rgba(0, 0, 0, 0.52)" }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="sig-modal-title"
    >
      <div class="panel-frame w-full max-w-2xl overflow-hidden">
        <div
          class="flex items-center justify-between border-b px-5 py-3.5"
          style={{ borderColor: "var(--border-hairline)" }}
        >
          <div>
            <h2 id="sig-modal-title" class="text-base font-bold">
              {t.sigModalTitle}
            </h2>
            <p class="text-xs" style={{ color: "var(--ink-muted)" }}>
              {t.sigModalSub}
            </p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label={t.sigModalCloseAria}
            class="pressable btn-subtle flex h-8 w-8 items-center justify-center"
          >
            <IconX size={16} />
          </button>
        </div>

        <div
          class="flex gap-2 border-b px-5 py-2.5"
          style={{
            borderColor: "var(--border-hairline)",
            backgroundColor: "var(--surface-subtle)",
          }}
        >
          <button
            type="button"
            onClick={() => setTab("signature")}
            class={`pressable inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold ${
              tab === "signature" ? "btn-ink" : "btn-subtle"
            }`}
          >
            <IconPenTool size={14} />
            <span>{t.sigTabHand}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("stamp")}
            class={`pressable inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold ${
              tab === "stamp" ? "btn-ink" : "btn-subtle"
            }`}
          >
            <IconStamp size={14} />
            <span>{t.sigTabStamp}</span>
          </button>
        </div>

        <div class="space-y-4 p-5">
          {tab === "signature" ? (
            <>
              <div class="flex flex-wrap items-center justify-between gap-3">
                <div class="flex items-center gap-2">
                  <span
                    class="text-xs font-semibold"
                    style={{ color: "var(--ink-secondary)" }}
                  >
                    {t.sigInkLabel}
                  </span>
                  {INK_VALUES.map((val, idx) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setInkColor(val)}
                      aria-label={t.sigInkColors[idx] ?? val}
                      aria-pressed={inkColor === val}
                      class="h-6 w-6 rounded-full border-2 transition-transform"
                      style={{
                        backgroundColor: val,
                        borderColor:
                          inkColor === val
                            ? "var(--border-strong)"
                            : "transparent",
                        transform: inkColor === val ? "scale(1.15)" : "scale(1)",
                      }}
                    />
                  ))}
                </div>

                <label
                  class="flex items-center gap-2 text-xs font-medium"
                  style={{ color: "var(--ink-secondary)" }}
                >
                  <span>{t.sigThicknessLabel}</span>
                  <input
                    type="range"
                    min="1.8"
                    max="6"
                    step="0.2"
                    value={baseThickness}
                    onInput={(e) =>
                      setBaseThickness(
                        Number((e.currentTarget as HTMLInputElement).value)
                      )
                    }
                    class="w-24"
                  />
                </label>
              </div>

              <div
                class="relative overflow-hidden rounded-xl border-2 border-dashed"
                style={{
                  borderColor: "var(--border-hairline)",
                  backgroundColor: "#ffffff",
                }}
              >
                <canvas
                  ref={canvasRef}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  class="block h-[200px] w-full cursor-crosshair touch-none"
                  aria-label={t.sigCanvasAria}
                />
                {!hasInk && (
                  <div class="pointer-events-none absolute inset-0 flex items-center justify-center px-4 text-center text-xs font-medium text-neutral-400">
                    {t.sigPlaceholder}
                  </div>
                )}
              </div>

              <div class="flex flex-wrap items-center gap-3">
                <div class="min-w-[180px] flex-1">
                  <label class="ed-label" htmlFor="sig-name-input">
                    {t.sigNameLabel}
                  </label>
                  <input
                    id="sig-name-input"
                    type="text"
                    class="ed-input"
                    value={name}
                    onInput={(e) =>
                      setName((e.currentTarget as HTMLInputElement).value)
                    }
                  />
                </div>
                <div class="flex items-end gap-2 pt-5">
                  <button
                    type="button"
                    onClick={clearCanvas}
                    class="pressable btn-subtle px-3 py-2 text-xs font-semibold"
                  >
                    {t.sigClearBtn}
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmSignature}
                    class="pressable btn-ink inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold"
                  >
                    <IconCheck size={14} />
                    <span>{t.sigSaveInsertBtn}</span>
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div class="space-y-4">
              <input
                ref={stampInputRef}
                type="file"
                accept="image/png,image/webp,image/jpeg"
                class="hidden"
                onChange={handleStampFile}
              />
              <div
                class="flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center"
                style={{
                  borderColor: "var(--border-hairline)",
                  backgroundColor: "var(--surface-subtle)",
                }}
              >
                {stampPreview ? (
                  <img
                    src={stampPreview}
                    alt={t.sigStampAlt}
                    class="mb-3 max-h-36 max-w-full rounded border bg-white object-contain p-2"
                  />
                ) : (
                  <IconStamp size={28} class="mb-2 opacity-60" />
                )}
                <button
                  type="button"
                  onClick={() => stampInputRef.current?.click()}
                  class="pressable btn-outline inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold"
                >
                  <IconUpload size={14} />
                  <span>{stampPreview ? t.sigStampChange : t.sigStampPick}</span>
                </button>
              </div>

              <div class="flex flex-wrap items-end gap-3">
                <div class="min-w-[180px] flex-1">
                  <label class="ed-label" htmlFor="stamp-name-input">
                    {t.sigStampNameLabel}
                  </label>
                  <input
                    id="stamp-name-input"
                    type="text"
                    class="ed-input"
                    value={stampName}
                    onInput={(e) =>
                      setStampName((e.currentTarget as HTMLInputElement).value)
                    }
                  />
                </div>
                <button
                  type="button"
                  onClick={handleConfirmStamp}
                  class="pressable btn-ink inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold"
                >
                  <IconCheck size={14} />
                  <span>{t.sigSaveInsertBtn}</span>
                </button>
              </div>
            </div>
          )}

          {error && (
            <p
              role="alert"
              class="rounded-lg border px-3 py-2 text-xs font-medium"
              style={{
                backgroundColor: "var(--danger-bg)",
                color: "var(--danger-ink)",
                borderColor: "var(--danger-border)",
              }}
            >
              {error}
            </p>
          )}

          {savedItems.length > 0 && (
            <div
              class="border-t pt-3.5"
              style={{ borderColor: "var(--border-hairline)" }}
            >
              <div
                class="mb-2 text-xs font-semibold"
                style={{ color: "var(--ink-secondary)" }}
              >
                {t.sigSavedHeading(savedItems.length)}
              </div>
              <div class="grid max-h-36 grid-cols-2 gap-2 overflow-y-auto thin-scroll sm:grid-cols-3">
                {savedItems.map((item) => (
                  <div
                    key={item.id}
                    class="flex flex-col justify-between rounded-lg border p-2"
                    style={{
                      borderColor: "var(--border-hairline)",
                      backgroundColor: "var(--surface-subtle)",
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onInsertExisting(item);
                        onClose();
                      }}
                      class="flex h-12 items-center justify-center rounded bg-white p-1"
                      title={t.sigInsertTitle(item.name)}
                    >
                      <img
                        src={item.dataUrl}
                        alt={item.name}
                        class="max-h-10 max-w-full object-contain"
                      />
                    </button>
                    <div class="mt-1.5 flex items-center justify-between gap-1">
                      <span class="truncate text-[11px] font-medium">
                        {item.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteSaved(item.id)}
                        aria-label={t.sigDeleteAria(item.name)}
                        class="rounded p-1 opacity-70 hover:opacity-100"
                      >
                        <IconTrash size={12} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
