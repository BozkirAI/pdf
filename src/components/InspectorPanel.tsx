import type { JSX } from "preact";
import { useRef, useState } from "preact/hooks";
import type {
  IdCardConfig,
  MetadataConfig,
  NUpConfig,
  NumberingPosition,
  PageNumberingConfig,
  SavedSignatureItem,
  WatermarkConfig,
  WorkbenchTool,
  WorkspacePage,
} from "../types/pdf";
import type { Locale } from "../lib/i18n";
import { WORKBENCH_STRINGS } from "../lib/i18nWorkbench";
import type { DrawToolMode } from "./PageCanvasStage";
import {
  IconCheck,
  IconCopy,
  IconDownload,
  IconFileText,
  IconIdCard,
  IconImage,
  IconLoader,
  IconPenTool,
  IconPlus,
  IconPrinter,
  IconRotateCw,
  IconScissors,
  IconShieldAlert,
  IconShieldCheck,
  IconStamp,
  IconTrash,
  IconUpload,
} from "./Icons";

interface InspectorPanelProps {
  locale: Locale;
  tool: WorkbenchTool;
  pages: WorkspacePage[];
  activePage: WorkspacePage | null;
  activePageIndex: number;
  onSelectRange: (expr: string) => void;
  onSelectPreset: (kind: "all" | "none" | "odd" | "even") => void;
  onRotateSelected: (deg: 90 | 180 | 270) => void;
  onDeleteSelected: () => void;
  onInsertBlankPage: (style: "plain" | "lined" | "grid") => void;
  onSplitSelected: () => void;
  onSplitRanges: (rangesExpr: string) => void;
  onSplitEveryPage: () => void;
  drawMode: DrawToolMode;
  drawColor: string;
  drawFontSize: number;
  savedSignatures: SavedSignatureItem[];
  onSetDrawMode: (m: DrawToolMode) => void;
  onSetDrawColor: (c: string) => void;
  onSetDrawFontSize: (s: number) => void;
  onOpenSignatureModal: (tab: "signature" | "stamp") => void;
  onQuickInsertSaved: (item: SavedSignatureItem) => void;
  onClearActiveAnnotations: () => void;
  trueRedactionDpi: number;
  isBurningRedaction: boolean;
  onSetRedactionDpi: (dpi: number) => void;
  onBurnTrueRedactions: () => void;
  onClearActiveRedactions: () => void;
  numbering: PageNumberingConfig;
  watermark: WatermarkConfig;
  metadata: MetadataConfig;
  onChangeNumbering: (patch: Partial<PageNumberingConfig>) => void;
  onChangeWatermark: (patch: Partial<WatermarkConfig>) => void;
  onChangeMetadata: (patch: Partial<MetadataConfig>) => void;
  printSubMode: "nup" | "idcard";
  nupConfig: NUpConfig;
  idCardConfig: IdCardConfig;
  isBusyAction: boolean;
  onSetPrintSubMode: (mode: "nup" | "idcard") => void;
  onChangeNUp: (patch: Partial<NUpConfig>) => void;
  onExportNUp: () => void;
  onChangeIdCard: (patch: Partial<IdCardConfig>) => void;
  onPickIdCardImage: (side: "front" | "back", file: File) => void;
  onExportIdCard: () => void;
  extractedText: string;
  extractedMarkdown: string;
  isExtractingText: boolean;
  onPhotosToA4Pdf: (
    files: File[],
    enhanceContrast: boolean,
    appendToWorkspace: boolean
  ) => void;
  onExportImageZip: (format: "png" | "jpeg", dpi: number) => void;
  onExtractText: () => void;
  onDownloadText: (format: "txt" | "md") => void;
}

export function InspectorPanel(props: InspectorPanelProps): JSX.Element {
  const { locale, tool, pages, activePage } = props;
  const t = WORKBENCH_STRINGS[locale];
  const [rangeInput, setRangeInput] = useState("1-2");
  const [splitExpr, setSplitExpr] = useState("1-2; 3-4");
  const [blankStyle, setBlankStyle] = useState<"plain" | "lined" | "grid">(
    "lined"
  );
  const [photoEnhance, setPhotoEnhance] = useState(true);
  const [photoAppend, setPhotoAppend] = useState(false);
  const [zipFormat, setZipFormat] = useState<"png" | "jpeg">("png");
  const [zipDpi, setZipDpi] = useState(180);
  const [copiedText, setCopiedText] = useState(false);

  const frontInputRef = useRef<HTMLInputElement>(null);
  const backInputRef = useRef<HTMLInputElement>(null);
  const photosInputRef = useRef<HTMLInputElement>(null);

  const selectedCount = pages.filter((p) => p.selected).length;
  const totalRedactions = pages.reduce((acc, p) => acc + p.redactions.length, 0);

  return (
    <aside
      aria-label={t.inspectorAsideAria}
      class="flex h-full flex-col border-s"
      style={{
        borderColor: "var(--border-hairline)",
        backgroundColor: "var(--surface-page)",
      }}
    >
      <div class="flex-1 space-y-5 overflow-y-auto p-4 thin-scroll">
        {/* === 1. ORGANIZE & SPLIT === */}
        {tool === "organize" && (
          <>
            <div>
              <h2 class="text-sm font-bold">{t.orgHeading}</h2>
              <p class="mt-0.5 text-xs" style={{ color: "var(--ink-muted)" }}>
                {t.orgSelected}{" "}
                <strong style={{ color: "var(--ink-primary)" }}>
                  {selectedCount}
                </strong>{" "}
                / {pages.length}
              </p>

              <div class="mt-3 grid grid-cols-4 gap-1.5">
                {(["all", "odd", "even", "none"] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => props.onSelectPreset(k)}
                    class="pressable btn-subtle py-1.5 text-[11px] font-semibold"
                  >
                    {t.orgPresets[k]}
                  </button>
                ))}
              </div>

              <div class="mt-2.5 flex gap-1.5">
                <input
                  type="text"
                  value={rangeInput}
                  onInput={(e) =>
                    setRangeInput((e.currentTarget as HTMLInputElement).value)
                  }
                  placeholder={t.orgRangePlaceholder}
                  aria-label={t.orgRangeAria}
                  class="ed-input flex-1"
                />
                <button
                  type="button"
                  onClick={() => props.onSelectRange(rangeInput)}
                  class="pressable btn-subtle shrink-0 px-3 text-xs font-semibold"
                >
                  {t.orgSelectBtn}
                </button>
              </div>
            </div>

            <div
              class="border-t pt-4"
              style={{ borderColor: "var(--border-hairline)" }}
            >
              <div class="ed-label">{t.orgRotateDeleteLabel}</div>
              <div class="grid grid-cols-3 gap-1.5">
                {([90, 180, 270] as const).map((deg) => (
                  <button
                    key={deg}
                    type="button"
                    disabled={pages.length === 0}
                    onClick={() => props.onRotateSelected(deg)}
                    class="pressable btn-subtle inline-flex items-center justify-center gap-1 py-1.5 text-xs font-semibold"
                  >
                    <IconRotateCw size={12} />
                    <span>{deg}°</span>
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={selectedCount === 0}
                onClick={props.onDeleteSelected}
                class="pressable mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-semibold"
                style={{
                  borderColor: "var(--danger-border)",
                  backgroundColor: "var(--danger-bg)",
                  color: "var(--danger-ink)",
                }}
              >
                <IconTrash size={14} />
                <span>{t.orgDeleteSelected(selectedCount)}</span>
              </button>
            </div>

            <div
              class="border-t pt-4"
              style={{ borderColor: "var(--border-hairline)" }}
            >
              <div class="ed-label">{t.orgBlankLabel}</div>
              <div class="grid grid-cols-3 gap-1.5">
                {(["plain", "lined", "grid"] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setBlankStyle(st)}
                    class={`pressable py-1.5 text-xs font-semibold ${
                      blankStyle === st ? "btn-ink" : "btn-subtle"
                    }`}
                  >
                    {t.orgBlankStyles[st]}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => props.onInsertBlankPage(blankStyle)}
                class="pressable btn-outline mt-2 flex w-full items-center justify-center gap-1.5 py-2 text-xs font-semibold"
              >
                <IconPlus size={14} />
                <span>{t.orgAddBlankBtn}</span>
              </button>
            </div>

            <div
              class="border-t pt-4"
              style={{ borderColor: "var(--border-hairline)" }}
            >
              <div class="mb-2 flex items-center gap-1.5 text-xs font-bold">
                <IconScissors size={14} />
                <span>{t.orgSplitHeading}</span>
              </div>

              <button
                type="button"
                disabled={selectedCount === 0 || props.isBusyAction}
                onClick={props.onSplitSelected}
                class="pressable btn-ink mb-2.5 flex w-full items-center justify-center gap-1.5 py-2 text-xs font-bold"
              >
                <IconDownload size={14} />
                <span>{t.orgSplitSelectedBtn(selectedCount)}</span>
              </button>

              <label class="ed-label" htmlFor="split-ranges-input">
                {t.orgSplitRangeLabel}
              </label>
              <div class="flex gap-1.5">
                <input
                  id="split-ranges-input"
                  type="text"
                  value={splitExpr}
                  onInput={(e) =>
                    setSplitExpr((e.currentTarget as HTMLInputElement).value)
                  }
                  placeholder="1-2; 3-4"
                  class="ed-input flex-1"
                />
                <button
                  type="button"
                  disabled={pages.length === 0 || props.isBusyAction}
                  onClick={() => props.onSplitRanges(splitExpr)}
                  class="pressable btn-subtle shrink-0 px-3 text-xs font-semibold"
                >
                  {t.orgSplitRangeBtn}
                </button>
              </div>

              <button
                type="button"
                disabled={pages.length === 0 || props.isBusyAction}
                onClick={props.onSplitEveryPage}
                class="pressable btn-subtle mt-2 flex w-full items-center justify-center gap-1.5 py-1.5 text-xs font-semibold"
              >
                <span>{t.orgSplitEveryBtn}</span>
              </button>
            </div>
          </>
        )}

        {/* === 2. ANNOTATE & SIGN === */}
        {tool === "annotate" && (
          <>
            <div>
              <h2 class="text-sm font-bold">{t.annHeading}</h2>
              <p class="mt-0.5 text-xs" style={{ color: "var(--ink-muted)" }}>
                {t.annSubtitle}
              </p>

              <div class="mt-3 grid grid-cols-2 gap-1.5">
                {(
                  [
                    "select",
                    "text",
                    "date",
                    "check",
                    "highlight",
                    "rect",
                    "arrow",
                  ] as const
                ).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => props.onSetDrawMode(m)}
                    class={`pressable px-2.5 py-2 text-left text-xs font-semibold ${
                      props.drawMode === m ? "btn-ink" : "btn-subtle"
                    }`}
                  >
                    {t.annTools[m]}
                  </button>
                ))}
              </div>
            </div>

            <div
              class="grid grid-cols-2 gap-3 border-t pt-4"
              style={{ borderColor: "var(--border-hairline)" }}
            >
              <div>
                <label class="ed-label" htmlFor="ann-color">
                  {t.annColorLabel}
                </label>
                <input
                  id="ann-color"
                  type="color"
                  value={props.drawColor}
                  onInput={(e) =>
                    props.onSetDrawColor(
                      (e.currentTarget as HTMLInputElement).value
                    )
                  }
                  class="h-9 w-full cursor-pointer rounded-lg border p-1"
                  style={{ borderColor: "var(--border-hairline)" }}
                />
              </div>
              <div>
                <label class="ed-label" htmlFor="ann-size">
                  {t.annFontSizeLabel(props.drawFontSize)}
                </label>
                <input
                  id="ann-size"
                  type="range"
                  min="9"
                  max="32"
                  value={props.drawFontSize}
                  onInput={(e) =>
                    props.onSetDrawFontSize(
                      Number((e.currentTarget as HTMLInputElement).value)
                    )
                  }
                  class="mt-2 w-full"
                />
              </div>
            </div>

            <div
              class="space-y-2 border-t pt-4"
              style={{ borderColor: "var(--border-hairline)" }}
            >
              <div class="ed-label">{t.annSigSectionLabel}</div>
              <button
                type="button"
                disabled={!activePage}
                onClick={() => props.onOpenSignatureModal("signature")}
                class="pressable btn-ink flex w-full items-center justify-center gap-1.5 py-2.5 text-xs font-bold"
              >
                <IconPenTool size={14} />
                <span>{t.annDrawSigBtn}</span>
              </button>
              <button
                type="button"
                disabled={!activePage}
                onClick={() => props.onOpenSignatureModal("stamp")}
                class="pressable btn-outline flex w-full items-center justify-center gap-1.5 py-2 text-xs font-semibold"
              >
                <IconStamp size={14} />
                <span>{t.annAddStampBtn}</span>
              </button>

              {props.savedSignatures.length > 0 && (
                <div class="pt-2">
                  <div
                    class="mb-1.5 text-[11px] font-semibold"
                    style={{ color: "var(--ink-muted)" }}
                  >
                    {t.annQuickInsertLabel}
                  </div>
                  <div class="grid grid-cols-2 gap-1.5">
                    {props.savedSignatures.slice(0, 6).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        disabled={!activePage}
                        onClick={() => props.onQuickInsertSaved(item)}
                        class="pressable flex flex-col items-center rounded-lg border bg-white p-1.5 text-black"
                        style={{ borderColor: "var(--border-hairline)" }}
                      >
                        <img
                          src={item.dataUrl}
                          alt={item.name}
                          class="h-8 max-w-full object-contain"
                        />
                        <span class="mt-1 max-w-full truncate text-[10px] font-semibold">
                          {item.name}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {activePage && activePage.annotations.length > 0 && (
              <div
                class="border-t pt-3"
                style={{ borderColor: "var(--border-hairline)" }}
              >
                <button
                  type="button"
                  onClick={props.onClearActiveAnnotations}
                  class="pressable btn-subtle w-full py-1.5 text-xs font-semibold"
                >
                  {t.annClearPageBtn(activePage.annotations.length)}
                </button>
              </div>
            )}
          </>
        )}

        {/* === 3. TRUE PIXEL REDACTION === */}
        {tool === "redact" && (
          <>
            <div>
              <div class="flex items-center gap-1.5 text-sm font-bold">
                <IconShieldAlert size={16} />
                <span>{t.redHeading}</span>
              </div>
              <p
                class="mt-1 text-xs leading-relaxed"
                style={{ color: "var(--ink-secondary)" }}
              >
                {t.redDescBefore}
                <strong style={{ color: "var(--ink-primary)" }}>
                  {t.redDescStrong}
                </strong>
                {t.redDescAfter}
              </p>
            </div>

            <div
              class="rounded-xl border p-3 text-xs"
              style={{
                borderColor: "var(--border-hairline)",
                backgroundColor: "var(--surface-subtle)",
              }}
            >
              <div class="flex items-center justify-between">
                <span style={{ color: "var(--ink-secondary)" }}>
                  {t.redActiveCount}
                </span>
                <span class="font-mono-code font-bold">
                  {activePage?.redactions.length ?? 0}
                </span>
              </div>
              <div class="mt-1 flex items-center justify-between">
                <span style={{ color: "var(--ink-secondary)" }}>
                  {t.redTotalCount}
                </span>
                <span class="font-mono-code font-bold">{totalRedactions}</span>
              </div>
            </div>

            <div>
              <label class="ed-label" htmlFor="redact-dpi">
                {t.redDpiLabel}
              </label>
              <select
                id="redact-dpi"
                class="ed-input"
                value={props.trueRedactionDpi}
                onChange={(e) =>
                  props.onSetRedactionDpi(
                    Number((e.currentTarget as HTMLSelectElement).value)
                  )
                }
              >
                <option value={180}>{t.redDpi180}</option>
                <option value={216}>{t.redDpi216}</option>
                <option value={300}>{t.redDpi300}</option>
              </select>
            </div>

            <button
              type="button"
              disabled={totalRedactions === 0 || props.isBurningRedaction}
              onClick={props.onBurnTrueRedactions}
              class="pressable btn-ink flex w-full items-center justify-center gap-2 py-2.5 text-xs font-bold"
            >
              {props.isBurningRedaction ? (
                <IconLoader size={15} />
              ) : (
                <IconShieldCheck size={15} />
              )}
              <span>
                {props.isBurningRedaction ? t.redBurnWorking : t.redBurnBtn}
              </span>
            </button>

            {activePage && activePage.redactions.length > 0 && (
              <button
                type="button"
                onClick={props.onClearActiveRedactions}
                class="pressable btn-subtle w-full py-1.5 text-xs font-semibold"
              >
                {t.redClearPageBtn}
              </button>
            )}

            <p
              class="text-[11px] leading-relaxed"
              style={{ color: "var(--ink-muted)" }}
            >
              {t.redAutoNote}
            </p>
          </>
        )}

        {/* === 4. NUMBERING, WATERMARK & METADATA SCRUBBER === */}
        {tool === "polish" && (
          <>
            <div class="space-y-3">
              <div class="flex items-center justify-between">
                <h2 class="text-sm font-bold">{t.polNumHeading}</h2>
                <label class="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={props.numbering.enabled}
                    onChange={(e) =>
                      props.onChangeNumbering({
                        enabled: (e.currentTarget as HTMLInputElement).checked,
                      })
                    }
                    class="h-4 w-4 accent-current"
                  />
                  <span>{t.activeLabel}</span>
                </label>
              </div>

              <div class="grid grid-cols-2 gap-2">
                <div>
                  <label class="ed-label" htmlFor="num-mode">
                    {t.polFormatLabel}
                  </label>
                  <select
                    id="num-mode"
                    class="ed-input"
                    value={props.numbering.mode}
                    onChange={(e) =>
                      props.onChangeNumbering({
                        mode: (e.currentTarget as HTMLSelectElement)
                          .value as PageNumberingConfig["mode"],
                      })
                    }
                  >
                    <option value="page-of-total">{t.polModePageOfTotal}</option>
                    <option value="simple">{t.polModeSimple}</option>
                    <option value="bates">{t.polModeBates}</option>
                  </select>
                </div>
                <div>
                  <label class="ed-label" htmlFor="num-pos">
                    {t.polPosLabel}
                  </label>
                  <select
                    id="num-pos"
                    class="ed-input"
                    value={props.numbering.position}
                    onChange={(e) =>
                      props.onChangeNumbering({
                        position: (e.currentTarget as HTMLSelectElement)
                          .value as NumberingPosition,
                      })
                    }
                  >
                    {(
                      [
                        "bottom-center",
                        "bottom-right",
                        "bottom-left",
                        "top-right",
                        "top-center",
                      ] as const
                    ).map((pos) => (
                      <option key={pos} value={pos}>
                        {t.polPositions[pos]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div class="grid grid-cols-2 gap-2">
                <div>
                  <label class="ed-label" htmlFor="num-prefix">
                    {t.polPrefixLabel}
                  </label>
                  <input
                    id="num-prefix"
                    type="text"
                    class="ed-input"
                    value={props.numbering.prefix}
                    onInput={(e) =>
                      props.onChangeNumbering({
                        prefix: (e.currentTarget as HTMLInputElement).value,
                      })
                    }
                    placeholder={
                      props.numbering.mode === "bates"
                        ? "BZK"
                        : t.defaultNumberPrefix
                    }
                  />
                </div>
                <div>
                  <label class="ed-label" htmlFor="num-start">
                    {t.polStartLabel}
                  </label>
                  <input
                    id="num-start"
                    type="number"
                    min={1}
                    class="ed-input"
                    value={props.numbering.startNumber}
                    onInput={(e) =>
                      props.onChangeNumbering({
                        startNumber: Math.max(
                          1,
                          Number((e.currentTarget as HTMLInputElement).value) || 1
                        ),
                      })
                    }
                  />
                </div>
              </div>
            </div>

            <div
              class="space-y-3 border-t pt-4"
              style={{ borderColor: "var(--border-hairline)" }}
            >
              <div class="flex items-center justify-between">
                <h2 class="text-sm font-bold">{t.polWmHeading}</h2>
                <label class="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={props.watermark.enabled}
                    onChange={(e) =>
                      props.onChangeWatermark({
                        enabled: (e.currentTarget as HTMLInputElement).checked,
                      })
                    }
                    class="h-4 w-4 accent-current"
                  />
                  <span>{t.activeLabel}</span>
                </label>
              </div>

              <div class="flex flex-wrap gap-1.5">
                {t.polWmPresets.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() =>
                      props.onChangeWatermark({ enabled: true, text: preset })
                    }
                    class="pressable btn-subtle px-2 py-1 text-[11px] font-semibold"
                  >
                    {preset}
                  </button>
                ))}
              </div>

              <div>
                <label class="ed-label" htmlFor="wm-text">
                  {t.polWmTextLabel}
                </label>
                <input
                  id="wm-text"
                  type="text"
                  class="ed-input"
                  value={props.watermark.text}
                  onInput={(e) =>
                    props.onChangeWatermark({
                      text: (e.currentTarget as HTMLInputElement).value,
                    })
                  }
                />
              </div>

              <div class="grid grid-cols-2 gap-2">
                <div>
                  <label class="ed-label" htmlFor="wm-opacity">
                    {t.polWmOpacity(Math.round(props.watermark.opacity * 100))}
                  </label>
                  <input
                    id="wm-opacity"
                    type="range"
                    min="0.06"
                    max="0.5"
                    step="0.02"
                    value={props.watermark.opacity}
                    onInput={(e) =>
                      props.onChangeWatermark({
                        opacity: Number(
                          (e.currentTarget as HTMLInputElement).value
                        ),
                      })
                    }
                    class="w-full"
                  />
                </div>
                <div>
                  <label class="ed-label" htmlFor="wm-size">
                    {t.polWmSize(props.watermark.fontSize)}
                  </label>
                  <input
                    id="wm-size"
                    type="range"
                    min="28"
                    max="88"
                    value={props.watermark.fontSize}
                    onInput={(e) =>
                      props.onChangeWatermark({
                        fontSize: Number(
                          (e.currentTarget as HTMLInputElement).value
                        ),
                      })
                    }
                    class="w-full"
                  />
                </div>
              </div>
            </div>

            <div
              class="space-y-3 border-t pt-4"
              style={{ borderColor: "var(--border-hairline)" }}
            >
              <h2 class="text-sm font-bold">{t.polMetaHeading}</h2>

              <label
                class="flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-xs"
                style={{
                  borderColor: props.metadata.scrubAll
                    ? "var(--border-strong)"
                    : "var(--border-hairline)",
                  backgroundColor: "var(--surface-subtle)",
                }}
              >
                <input
                  type="checkbox"
                  checked={props.metadata.scrubAll}
                  onChange={(e) =>
                    props.onChangeMetadata({
                      scrubAll: (e.currentTarget as HTMLInputElement).checked,
                    })
                  }
                  class="mt-0.5 h-4 w-4 accent-current"
                />
                <span>
                  <strong class="block">{t.polScrubTitle}</strong>
                  <span style={{ color: "var(--ink-secondary)" }}>
                    {t.polScrubDesc}
                  </span>
                </span>
              </label>

              {!props.metadata.scrubAll && (
                <div class="space-y-2">
                  <div>
                    <label class="ed-label" htmlFor="meta-title">
                      {t.polMetaTitle}
                    </label>
                    <input
                      id="meta-title"
                      type="text"
                      class="ed-input"
                      value={props.metadata.title}
                      onInput={(e) =>
                        props.onChangeMetadata({
                          title: (e.currentTarget as HTMLInputElement).value,
                        })
                      }
                    />
                  </div>
                  <div>
                    <label class="ed-label" htmlFor="meta-author">
                      {t.polMetaAuthor}
                    </label>
                    <input
                      id="meta-author"
                      type="text"
                      class="ed-input"
                      value={props.metadata.author}
                      onInput={(e) =>
                        props.onChangeMetadata({
                          author: (e.currentTarget as HTMLInputElement).value,
                        })
                      }
                    />
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {/* === 5. PRINT SAVER (N-UP) & OFFICIAL ID CARD A4 ARRANGER === */}
        {tool === "print" && (
          <>
            <div class="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => props.onSetPrintSubMode("nup")}
                class={`pressable inline-flex items-center justify-center gap-1.5 py-2 text-xs font-bold ${
                  props.printSubMode === "nup" ? "btn-ink" : "btn-subtle"
                }`}
              >
                <IconPrinter size={14} />
                <span>{t.prtNupTab}</span>
              </button>
              <button
                type="button"
                onClick={() => props.onSetPrintSubMode("idcard")}
                class={`pressable inline-flex items-center justify-center gap-1.5 py-2 text-xs font-bold ${
                  props.printSubMode === "idcard" ? "btn-ink" : "btn-subtle"
                }`}
              >
                <IconIdCard size={14} />
                <span>{t.prtCardTab}</span>
              </button>
            </div>

            {props.printSubMode === "nup" ? (
              <div class="space-y-3.5">
                <div>
                  <h2 class="text-sm font-bold">{t.prtNupHeading}</h2>
                  <p
                    class="mt-0.5 text-xs"
                    style={{ color: "var(--ink-muted)" }}
                  >
                    {t.prtNupSub}
                  </p>
                </div>

                <div>
                  <div class="ed-label">{t.prtPagesPerSheet}</div>
                  <div class="grid grid-cols-2 gap-2">
                    {([2, 4] as const).map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => props.onChangeNUp({ pagesPerSheet: n })}
                        class={`pressable py-2 text-xs font-bold ${
                          props.nupConfig.pagesPerSheet === n
                            ? "btn-ink"
                            : "btn-subtle"
                        }`}
                      >
                        {t.prtNupOption(n, n === 2 ? 50 : 75)}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label class="ed-label" htmlFor="nup-orient">
                    {t.prtOrientLabel}
                  </label>
                  <select
                    id="nup-orient"
                    class="ed-input"
                    value={props.nupConfig.orientation}
                    onChange={(e) =>
                      props.onChangeNUp({
                        orientation: (e.currentTarget as HTMLSelectElement)
                          .value as NUpConfig["orientation"],
                      })
                    }
                  >
                    <option value="auto">{t.prtOrientAuto}</option>
                    <option value="landscape">{t.prtOrientLandscape}</option>
                    <option value="portrait">{t.prtOrientPortrait}</option>
                  </select>
                </div>

                <div class="grid grid-cols-2 gap-2">
                  <div>
                    <label class="ed-label" htmlFor="nup-margin">
                      {t.prtMarginLabel(props.nupConfig.marginMm)}
                    </label>
                    <input
                      id="nup-margin"
                      type="range"
                      min="4"
                      max="24"
                      value={props.nupConfig.marginMm}
                      onInput={(e) =>
                        props.onChangeNUp({
                          marginMm: Number(
                            (e.currentTarget as HTMLInputElement).value
                          ),
                        })
                      }
                      class="w-full"
                    />
                  </div>
                  <div>
                    <label class="ed-label" htmlFor="nup-gap">
                      {t.prtGapLabel(props.nupConfig.gapMm)}
                    </label>
                    <input
                      id="nup-gap"
                      type="range"
                      min="2"
                      max="16"
                      value={props.nupConfig.gapMm}
                      onInput={(e) =>
                        props.onChangeNUp({
                          gapMm: Number(
                            (e.currentTarget as HTMLInputElement).value
                          ),
                        })
                      }
                      class="w-full"
                    />
                  </div>
                </div>

                <label class="inline-flex cursor-pointer items-center gap-2 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={props.nupConfig.drawBorders}
                    onChange={(e) =>
                      props.onChangeNUp({
                        drawBorders: (e.currentTarget as HTMLInputElement)
                          .checked,
                      })
                    }
                    class="h-4 w-4 accent-current"
                  />
                  <span>{t.prtDrawBorders}</span>
                </label>

                <button
                  type="button"
                  disabled={pages.length === 0 || props.isBusyAction}
                  onClick={props.onExportNUp}
                  class="pressable btn-ink flex w-full items-center justify-center gap-2 py-2.5 text-xs font-bold"
                >
                  {props.isBusyAction ? (
                    <IconLoader size={15} />
                  ) : (
                    <IconDownload size={15} />
                  )}
                  <span>{t.prtExportNupBtn(props.nupConfig.pagesPerSheet)}</span>
                </button>
              </div>
            ) : (
              <div class="space-y-3.5">
                <div>
                  <h2 class="text-sm font-bold">{t.prtCardHeading}</h2>
                  <p
                    class="mt-0.5 text-xs"
                    style={{ color: "var(--ink-muted)" }}
                  >
                    {t.prtCardSub}
                  </p>
                </div>

                <input
                  ref={frontInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  class="hidden"
                  onChange={(e) => {
                    const f = (e.currentTarget as HTMLInputElement).files?.[0];
                    if (f) props.onPickIdCardImage("front", f);
                    (e.currentTarget as HTMLInputElement).value = "";
                  }}
                />
                <input
                  ref={backInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  class="hidden"
                  onChange={(e) => {
                    const f = (e.currentTarget as HTMLInputElement).files?.[0];
                    if (f) props.onPickIdCardImage("back", f);
                    (e.currentTarget as HTMLInputElement).value = "";
                  }}
                />

                <div class="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => frontInputRef.current?.click()}
                    class="pressable btn-outline flex flex-col items-center gap-1 py-3 text-xs font-semibold"
                  >
                    <IconUpload size={15} />
                    <span>
                      {props.idCardConfig.frontDataUrl
                        ? t.prtFrontChange
                        : t.prtFrontPick}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => backInputRef.current?.click()}
                    class="pressable btn-outline flex flex-col items-center gap-1 py-3 text-xs font-semibold"
                  >
                    <IconUpload size={15} />
                    <span>
                      {props.idCardConfig.backDataUrl
                        ? t.prtBackChange
                        : t.prtBackPick}
                    </span>
                  </button>
                </div>

                <div>
                  <div class="ed-label">{t.prtCardLayoutLabel}</div>
                  <div class="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => props.onChangeIdCard({ layout: "stacked" })}
                      class={`pressable py-1.5 text-xs font-semibold ${
                        props.idCardConfig.layout === "stacked"
                          ? "btn-ink"
                          : "btn-subtle"
                      }`}
                    >
                      {t.prtCardStacked}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        props.onChangeIdCard({ layout: "side-by-side" })
                      }
                      class={`pressable py-1.5 text-xs font-semibold ${
                        props.idCardConfig.layout === "side-by-side"
                          ? "btn-ink"
                          : "btn-subtle"
                      }`}
                    >
                      {t.prtCardSideBySide}
                    </button>
                  </div>
                </div>

                <div>
                  <label class="ed-label" htmlFor="idcard-label">
                    {t.prtCardTitleLabel}
                  </label>
                  <input
                    id="idcard-label"
                    type="text"
                    class="ed-input"
                    value={props.idCardConfig.labelText}
                    onInput={(e) =>
                      props.onChangeIdCard({
                        labelText: (e.currentTarget as HTMLInputElement).value,
                      })
                    }
                    placeholder={t.prtCardTitlePlaceholder}
                  />
                </div>

                <label class="flex cursor-pointer items-center gap-2 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={props.idCardConfig.drawCutMarks}
                    onChange={(e) =>
                      props.onChangeIdCard({
                        drawCutMarks: (e.currentTarget as HTMLInputElement)
                          .checked,
                      })
                    }
                    class="h-4 w-4 accent-current"
                  />
                  <span>{t.prtCardCutMarks}</span>
                </label>

                <label class="flex cursor-pointer items-center gap-2 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={props.idCardConfig.enhanceContrast}
                    onChange={(e) =>
                      props.onChangeIdCard({
                        enhanceContrast: (e.currentTarget as HTMLInputElement)
                          .checked,
                      })
                    }
                    class="h-4 w-4 accent-current"
                  />
                  <span>{t.prtCardContrast}</span>
                </label>

                <button
                  type="button"
                  disabled={
                    (!props.idCardConfig.frontDataUrl &&
                      !props.idCardConfig.backDataUrl) ||
                    props.isBusyAction
                  }
                  onClick={props.onExportIdCard}
                  class="pressable btn-ink flex w-full items-center justify-center gap-2 py-2.5 text-xs font-bold"
                >
                  {props.isBusyAction ? (
                    <IconLoader size={15} />
                  ) : (
                    <IconDownload size={15} />
                  )}
                  <span>{t.prtCardExportBtn}</span>
                </button>
              </div>
            )}
          </>
        )}

        {/* === 6. IMAGE & TEXT CONVERTERS === */}
        {tool === "convert" && (
          <>
            <div class="space-y-2.5">
              <div class="flex items-center gap-1.5 text-sm font-bold">
                <IconImage size={15} />
                <span>{t.cvtPhotosHeading}</span>
              </div>
              <p class="text-xs" style={{ color: "var(--ink-muted)" }}>
                {t.cvtPhotosSub}
              </p>

              <input
                ref={photosInputRef}
                type="file"
                multiple
                accept="image/png,image/jpeg,image/webp"
                class="hidden"
                onChange={(e) => {
                  const files = Array.from(
                    (e.currentTarget as HTMLInputElement).files ?? []
                  );
                  if (files.length > 0) {
                    props.onPhotosToA4Pdf(files, photoEnhance, photoAppend);
                  }
                  (e.currentTarget as HTMLInputElement).value = "";
                }}
              />

              <label class="flex cursor-pointer items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={photoEnhance}
                  onChange={(e) =>
                    setPhotoEnhance((e.currentTarget as HTMLInputElement).checked)
                  }
                  class="h-4 w-4 accent-current"
                />
                <span>{t.cvtPhotosEnhance}</span>
              </label>

              <label class="flex cursor-pointer items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={photoAppend}
                  onChange={(e) =>
                    setPhotoAppend((e.currentTarget as HTMLInputElement).checked)
                  }
                  class="h-4 w-4 accent-current"
                />
                <span>{t.cvtPhotosAppend}</span>
              </label>

              <button
                type="button"
                disabled={props.isBusyAction}
                onClick={() => photosInputRef.current?.click()}
                class="pressable btn-ink flex w-full items-center justify-center gap-1.5 py-2 text-xs font-bold"
              >
                <IconUpload size={14} />
                <span>{t.cvtPhotosBtn}</span>
              </button>
            </div>

            <div
              class="space-y-2.5 border-t pt-4"
              style={{ borderColor: "var(--border-hairline)" }}
            >
              <div class="text-sm font-bold">{t.cvtZipHeading}</div>
              <div class="grid grid-cols-2 gap-2">
                <div>
                  <label class="ed-label" htmlFor="zip-fmt">
                    {t.cvtZipFmtLabel}
                  </label>
                  <select
                    id="zip-fmt"
                    class="ed-input"
                    value={zipFormat}
                    onChange={(e) =>
                      setZipFormat(
                        (e.currentTarget as HTMLSelectElement).value as
                          | "png"
                          | "jpeg"
                      )
                    }
                  >
                    <option value="png">{t.cvtZipPng}</option>
                    <option value="jpeg">{t.cvtZipJpg}</option>
                  </select>
                </div>
                <div>
                  <label class="ed-label" htmlFor="zip-dpi">
                    DPI
                  </label>
                  <select
                    id="zip-dpi"
                    class="ed-input"
                    value={zipDpi}
                    onChange={(e) =>
                      setZipDpi(
                        Number((e.currentTarget as HTMLSelectElement).value)
                      )
                    }
                  >
                    <option value={150}>150 DPI</option>
                    <option value={180}>180 DPI</option>
                    <option value={300}>300 DPI</option>
                  </select>
                </div>
              </div>
              <button
                type="button"
                disabled={pages.length === 0 || props.isBusyAction}
                onClick={() => props.onExportImageZip(zipFormat, zipDpi)}
                class="pressable btn-outline flex w-full items-center justify-center gap-1.5 py-2 text-xs font-semibold"
              >
                <IconDownload size={14} />
                <span>{t.cvtZipBtn(pages.length)}</span>
              </button>
            </div>

            <div
              class="space-y-2.5 border-t pt-4"
              style={{ borderColor: "var(--border-hairline)" }}
            >
              <div class="flex items-center gap-1.5 text-sm font-bold">
                <IconFileText size={15} />
                <span>{t.cvtTextHeading}</span>
              </div>

              <button
                type="button"
                disabled={pages.length === 0 || props.isExtractingText}
                onClick={props.onExtractText}
                class="pressable btn-subtle flex w-full items-center justify-center gap-1.5 py-2 text-xs font-semibold"
              >
                {props.isExtractingText ? (
                  <IconLoader size={14} />
                ) : (
                  <IconFileText size={14} />
                )}
                <span>
                  {props.isExtractingText ? t.cvtTextWorking : t.cvtTextBtn}
                </span>
              </button>

              {props.extractedText && (
                <>
                  <textarea
                    readOnly
                    rows={7}
                    value={props.extractedText}
                    aria-label={t.cvtTextAria}
                    class="ed-input font-mono-code text-[11px] leading-relaxed"
                  />
                  <div class="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(props.extractedText);
                        setCopiedText(true);
                        setTimeout(() => setCopiedText(false), 1800);
                      }}
                      class="pressable btn-subtle inline-flex items-center justify-center gap-1 py-1.5 text-[11px] font-semibold"
                    >
                      {copiedText ? (
                        <IconCheck size={12} />
                      ) : (
                        <IconCopy size={12} />
                      )}
                      <span>{copiedText ? t.cvtCopied : t.cvtCopy}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => props.onDownloadText("txt")}
                      class="pressable btn-subtle py-1.5 text-[11px] font-semibold"
                    >
                      {t.cvtDownloadTxt}
                    </button>
                    <button
                      type="button"
                      onClick={() => props.onDownloadText("md")}
                      class="pressable btn-subtle py-1.5 text-[11px] font-semibold"
                    >
                      {t.cvtDownloadMd}
                    </button>
                  </div>
                </>
              )}
            </div>
          </>
        )}
      </div>
    </aside>
  );
}
