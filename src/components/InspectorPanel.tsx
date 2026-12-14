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
  tool: WorkbenchTool;
  pages: WorkspacePage[];
  activePage: WorkspacePage | null;
  activePageIndex: number;
  // Organize
  onSelectRange: (expr: string) => void;
  onSelectPreset: (kind: "all" | "none" | "odd" | "even") => void;
  onRotateSelected: (deg: 90 | 180 | 270) => void;
  onDeleteSelected: () => void;
  onInsertBlankPage: (style: "plain" | "lined" | "grid") => void;
  onSplitSelected: () => void;
  onSplitRanges: (rangesExpr: string) => void;
  onSplitEveryPage: () => void;
  // Annotate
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
  // Redact
  trueRedactionDpi: number;
  isBurningRedaction: boolean;
  onSetRedactionDpi: (dpi: number) => void;
  onBurnTrueRedactions: () => void;
  onClearActiveRedactions: () => void;
  // Polish (Numbering + Watermark + Metadata)
  numbering: PageNumberingConfig;
  watermark: WatermarkConfig;
  metadata: MetadataConfig;
  onChangeNumbering: (patch: Partial<PageNumberingConfig>) => void;
  onChangeWatermark: (patch: Partial<WatermarkConfig>) => void;
  onChangeMetadata: (patch: Partial<MetadataConfig>) => void;
  // Print (N-Up + ID Card)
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
  // Convert (Images->PDF, PDF->Images ZIP, Text Extract)
  extractedText: string;
  extractedMarkdown: string;
  isExtractingText: boolean;
  onPhotosToA4Pdf: (files: File[], enhanceContrast: boolean, appendToWorkspace: boolean) => void;
  onExportImageZip: (format: "png" | "jpeg", dpi: number) => void;
  onExtractText: () => void;
  onDownloadText: (format: "txt" | "md") => void;
}

export function InspectorPanel(props: InspectorPanelProps): JSX.Element {
  const { tool, pages, activePage } = props;
  const [rangeInput, setRangeInput] = useState("1-2");
  const [splitExpr, setSplitExpr] = useState("1-2; 3-4");
  const [blankStyle, setBlankStyle] = useState<"plain" | "lined" | "grid">("lined");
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
      aria-label="Araç ayarları paneli"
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
              <h2 class="text-sm font-bold">Sayfa Seçimi ve Yönetim</h2>
              <p class="mt-0.5 text-xs" style={{ color: "var(--ink-muted)" }}>
                Seçili sayfa: <strong style={{ color: "var(--ink-primary)" }}>{selectedCount}</strong> / {pages.length}
              </p>

              <div class="mt-3 grid grid-cols-4 gap-1.5">
                {(
                  [
                    ["all", "Tümü"],
                    ["odd", "Tek"],
                    ["even", "Çift"],
                    ["none", "Temizle"],
                  ] as const
                ).map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => props.onSelectPreset(k)}
                    class="pressable btn-subtle py-1.5 text-[11px] font-semibold"
                  >
                    {lbl}
                  </button>
                ))}
              </div>

              <div class="mt-2.5 flex gap-1.5">
                <input
                  type="text"
                  value={rangeInput}
                  onInput={(e) => setRangeInput((e.currentTarget as HTMLInputElement).value)}
                  placeholder="Örn: 1-3, 5"
                  aria-label="Sayfa aralığı seç"
                  class="ed-input flex-1"
                />
                <button
                  type="button"
                  onClick={() => props.onSelectRange(rangeInput)}
                  class="pressable btn-subtle shrink-0 px-3 text-xs font-semibold"
                >
                  Seç
                </button>
              </div>
            </div>

            <div class="border-t pt-4" style={{ borderColor: "var(--border-hairline)" }}>
              <div class="ed-label">Döndür ve Sil (Seçili veya Aktif Sayfa)</div>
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
                <span>Seçili Sayfaları Sil ({selectedCount})</span>
              </button>
            </div>

            <div class="border-t pt-4" style={{ borderColor: "var(--border-hairline)" }}>
              <div class="ed-label">Boş Not Sayfası Ekle (A4)</div>
              <div class="grid grid-cols-3 gap-1.5">
                {(
                  [
                    ["plain", "Düz"],
                    ["lined", "Çizgili"],
                    ["grid", "Kareli"],
                  ] as const
                ).map(([st, lbl]) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setBlankStyle(st)}
                    class={`pressable py-1.5 text-xs font-semibold ${
                      blankStyle === st ? "btn-ink" : "btn-subtle"
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => props.onInsertBlankPage(blankStyle)}
                class="pressable btn-outline mt-2 flex w-full items-center justify-center gap-1.5 py-2 text-xs font-semibold"
              >
                <IconPlus size={14} />
                <span>Çalışma Masasına Boş Sayfa Ekle</span>
              </button>
            </div>

            <div class="border-t pt-4" style={{ borderColor: "var(--border-hairline)" }}>
              <div class="mb-2 flex items-center gap-1.5 text-xs font-bold">
                <IconScissors size={14} />
                <span>PDF Böl ve Ayır (Split / Extract)</span>
              </div>

              <button
                type="button"
                disabled={selectedCount === 0 || props.isBusyAction}
                onClick={props.onSplitSelected}
                class="pressable btn-ink mb-2.5 flex w-full items-center justify-center gap-1.5 py-2 text-xs font-bold"
              >
                <IconDownload size={14} />
                <span>Seçili Sayfaları Ayrı PDF İndir ({selectedCount})</span>
              </button>

              <label class="ed-label" htmlFor="split-ranges-input">
                Aralık grupları (noktalı virgülle ayır)
              </label>
              <div class="flex gap-1.5">
                <input
                  id="split-ranges-input"
                  type="text"
                  value={splitExpr}
                  onInput={(e) => setSplitExpr((e.currentTarget as HTMLInputElement).value)}
                  placeholder="1-2; 3-4"
                  class="ed-input flex-1"
                />
                <button
                  type="button"
                  disabled={pages.length === 0 || props.isBusyAction}
                  onClick={() => props.onSplitRanges(splitExpr)}
                  class="pressable btn-subtle shrink-0 px-3 text-xs font-semibold"
                >
                  ZIP Böl
                </button>
              </div>

              <button
                type="button"
                disabled={pages.length === 0 || props.isBusyAction}
                onClick={props.onSplitEveryPage}
                class="pressable btn-subtle mt-2 flex w-full items-center justify-center gap-1.5 py-1.5 text-xs font-semibold"
              >
                <span>Her Sayfayı Ayrı PDF Yap (ZIP)</span>
              </button>
            </div>
          </>
        )}

        {/* === 2. ANNOTATE & SIGN === */}
        {tool === "annotate" && (
          <>
            <div>
              <h2 class="text-sm font-bold">Üzerine Yaz, İmzala ve Kaşele</h2>
              <p class="mt-0.5 text-xs" style={{ color: "var(--ink-muted)" }}>
                Aracı seç, sonra sayfa tuvalinde tıklayarak veya sürükleyerek yerleştir.
              </p>

              <div class="mt-3 grid grid-cols-2 gap-1.5">
                {(
                  [
                    ["select", "Taşı / Seç"],
                    ["text", "Metin Kutusu"],
                    ["date", "Tarih Damgası"],
                    ["check", "Onay İşareti ✓"],
                    ["highlight", "Fosforlu Vurgu"],
                    ["rect", "Dikdörtgen"],
                    ["arrow", "Ok Çizimi"],
                  ] as const
                ).map(([m, label]) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => props.onSetDrawMode(m)}
                    class={`pressable px-2.5 py-2 text-left text-xs font-semibold ${
                      props.drawMode === m ? "btn-ink" : "btn-subtle"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div class="grid grid-cols-2 gap-3 border-t pt-4" style={{ borderColor: "var(--border-hairline)" }}>
              <div>
                <label class="ed-label" htmlFor="ann-color">
                  Renk
                </label>
                <input
                  id="ann-color"
                  type="color"
                  value={props.drawColor}
                  onInput={(e) =>
                    props.onSetDrawColor((e.currentTarget as HTMLInputElement).value)
                  }
                  class="h-9 w-full cursor-pointer rounded-lg border p-1"
                  style={{ borderColor: "var(--border-hairline)" }}
                />
              </div>
              <div>
                <label class="ed-label" htmlFor="ann-size">
                  Yazı Boyutu ({props.drawFontSize}pt)
                </label>
                <input
                  id="ann-size"
                  type="range"
                  min="9"
                  max="32"
                  value={props.drawFontSize}
                  onInput={(e) =>
                    props.onSetDrawFontSize(Number((e.currentTarget as HTMLInputElement).value))
                  }
                  class="mt-2 w-full"
                />
              </div>
            </div>

            <div class="space-y-2 border-t pt-4" style={{ borderColor: "var(--border-hairline)" }}>
              <div class="ed-label">El Yazısı İmza ve Kurumsal Kaşe</div>
              <button
                type="button"
                disabled={!activePage}
                onClick={() => props.onOpenSignatureModal("signature")}
                class="pressable btn-ink flex w-full items-center justify-center gap-1.5 py-2.5 text-xs font-bold"
              >
                <IconPenTool size={14} />
                <span>El Yazısı Bézier İmza Çiz</span>
              </button>
              <button
                type="button"
                disabled={!activePage}
                onClick={() => props.onOpenSignatureModal("stamp")}
                class="pressable btn-outline flex w-full items-center justify-center gap-1.5 py-2 text-xs font-semibold"
              >
                <IconStamp size={14} />
                <span>Şeffaf PNG Kurumsal Kaşe Ekle</span>
              </button>

              {props.savedSignatures.length > 0 && (
                <div class="pt-2">
                  <div class="mb-1.5 text-[11px] font-semibold" style={{ color: "var(--ink-muted)" }}>
                    Hızlı Ekle (Cihazdaki IndexedDB Kasası)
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
              <div class="border-t pt-3" style={{ borderColor: "var(--border-hairline)" }}>
                <button
                  type="button"
                  onClick={props.onClearActiveAnnotations}
                  class="pressable btn-subtle w-full py-1.5 text-xs font-semibold"
                >
                  Bu Sayfadaki Eklemeleri Temizle ({activePage.annotations.length})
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
                <span>Gerçek Kalıcı Karartma</span>
              </div>
              <p class="mt-1 text-xs leading-relaxed" style={{ color: "var(--ink-secondary)" }}>
                Sayfa tuvalinde gizlenecek T.C. Kimlik No, telefon veya satırın üzerine
                dikdörtgen çiz. Ardından{" "}
                <strong style={{ color: "var(--ink-primary)" }}>Piksellere Yak</strong>{" "}
                düğmesine bastığında ilgili sayfa yüksek DPI görsele dönüştürülür, pikseller
                kalıcı siyaha boyanır ve alttaki metin ağacı tamamen kazınır.
              </p>
            </div>

            <div class="rounded-xl border p-3 text-xs" style={{ borderColor: "var(--border-hairline)", backgroundColor: "var(--surface-subtle)" }}>
              <div class="flex items-center justify-between">
                <span style={{ color: "var(--ink-secondary)" }}>Aktif sayfadaki kutular:</span>
                <span class="font-mono-code font-bold">{activePage?.redactions.length ?? 0}</span>
              </div>
              <div class="mt-1 flex items-center justify-between">
                <span style={{ color: "var(--ink-secondary)" }}>Belge toplamı:</span>
                <span class="font-mono-code font-bold">{totalRedactions}</span>
              </div>
            </div>

            <div>
              <label class="ed-label" htmlFor="redact-dpi">
                Piksel Yakma Çözünürlüğü (DPI)
              </label>
              <select
                id="redact-dpi"
                class="ed-input"
                value={props.trueRedactionDpi}
                onChange={(e) =>
                  props.onSetRedactionDpi(Number((e.currentTarget as HTMLSelectElement).value))
                }
              >
                <option value={180}>180 DPI (Hızlı ve hafif)</option>
                <option value={216}>216 DPI (Önerilen — keskin baskı)</option>
                <option value={300}>300 DPI (Arşiv / yüksek netlik)</option>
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
                {props.isBurningRedaction
                  ? "Piksellere yakılıyor ve mühürleniyor..."
                  : "Piksellere Yak ve Kalıcı Mühürle"}
              </span>
            </button>

            {activePage && activePage.redactions.length > 0 && (
              <button
                type="button"
                onClick={props.onClearActiveRedactions}
                class="pressable btn-subtle w-full py-1.5 text-xs font-semibold"
              >
                Bu Sayfadaki Sansür Kutularını Kaldır
              </button>
            )}

            <p class="text-[11px] leading-relaxed" style={{ color: "var(--ink-muted)" }}>
              Not: "Tek Tıkla İndir" sırasında henüz mühürlenmemiş sansür kutuları da otomatik
              olarak True Pixel Redaction ile kalıcı yakılır.
            </p>
          </>
        )}

        {/* === 4. NUMBERING, WATERMARK & METADATA SCRUBBER === */}
        {tool === "polish" && (
          <>
            {/* Page Numbering & Bates */}
            <div class="space-y-3">
              <div class="flex items-center justify-between">
                <h2 class="text-sm font-bold">Sayfa & Bates Numaralandırma</h2>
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
                  <span>Aktif</span>
                </label>
              </div>

              <div class="grid grid-cols-2 gap-2">
                <div>
                  <label class="ed-label" htmlFor="num-mode">
                    Biçim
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
                    <option value="page-of-total">Sayfa 1 / N</option>
                    <option value="simple">Sadece 1, 2, 3</option>
                    <option value="bates">Bates (BZK-0001)</option>
                  </select>
                </div>
                <div>
                  <label class="ed-label" htmlFor="num-pos">
                    Konum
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
                    <option value="bottom-center">Alt Orta</option>
                    <option value="bottom-right">Alt Sağ</option>
                    <option value="bottom-left">Alt Sol</option>
                    <option value="top-right">Üst Sağ</option>
                    <option value="top-center">Üst Orta</option>
                  </select>
                </div>
              </div>

              <div class="grid grid-cols-2 gap-2">
                <div>
                  <label class="ed-label" htmlFor="num-prefix">
                    Ön Ek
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
                    placeholder={props.numbering.mode === "bates" ? "BZK" : "Sayfa"}
                  />
                </div>
                <div>
                  <label class="ed-label" htmlFor="num-start">
                    Başlangıç No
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

            {/* Watermark */}
            <div class="space-y-3 border-t pt-4" style={{ borderColor: "var(--border-hairline)" }}>
              <div class="flex items-center justify-between">
                <h2 class="text-sm font-bold">Çapraz Filigran</h2>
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
                  <span>Aktif</span>
                </label>
              </div>

              <div class="flex flex-wrap gap-1.5">
                {["ÖRNEKTİR", "GİZLİ", "TASLAK", "KOPYADIR"].map((preset) => (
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
                  Filigran Metni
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
                    Opaklık ({Math.round(props.watermark.opacity * 100)}%)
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
                        opacity: Number((e.currentTarget as HTMLInputElement).value),
                      })
                    }
                    class="w-full"
                  />
                </div>
                <div>
                  <label class="ed-label" htmlFor="wm-size">
                    Boyut ({props.watermark.fontSize}pt)
                  </label>
                  <input
                    id="wm-size"
                    type="range"
                    min="28"
                    max="88"
                    value={props.watermark.fontSize}
                    onInput={(e) =>
                      props.onChangeWatermark({
                        fontSize: Number((e.currentTarget as HTMLInputElement).value),
                      })
                    }
                    class="w-full"
                  />
                </div>
              </div>
            </div>

            {/* Metadata Scrubber */}
            <div class="space-y-3 border-t pt-4" style={{ borderColor: "var(--border-hairline)" }}>
              <div class="flex items-center justify-between">
                <h2 class="text-sm font-bold">Meta Veri Temizleyici</h2>
              </div>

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
                  <strong class="block">Tüm gizli meta verileri tek tıkla sıfırla</strong>
                  <span style={{ color: "var(--ink-secondary)" }}>
                    Yazar, oluşturucu yazılım, üretici, anahtar kelimeler ve tarih damgaları
                    çıktı PDF'ten tamamen temizlenir.
                  </span>
                </span>
              </label>

              {!props.metadata.scrubAll && (
                <div class="space-y-2">
                  <div>
                    <label class="ed-label" htmlFor="meta-title">
                      Belge Başlığı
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
                      Yazar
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
                <span>N-Up Tasarruf</span>
              </button>
              <button
                type="button"
                onClick={() => props.onSetPrintSubMode("idcard")}
                class={`pressable inline-flex items-center justify-center gap-1.5 py-2 text-xs font-bold ${
                  props.printSubMode === "idcard" ? "btn-ink" : "btn-subtle"
                }`}
              >
                <IconIdCard size={14} />
                <span>Kimlik Dizici</span>
              </button>
            </div>

            {props.printSubMode === "nup" ? (
              <div class="space-y-3.5">
                <div>
                  <h2 class="text-sm font-bold">Fotokopi Tasarruf Modu (N-Up)</h2>
                  <p class="mt-0.5 text-xs" style={{ color: "var(--ink-muted)" }}>
                    2 veya 4 PDF sayfasını tek bir A4 yaprağına yan yana ızgara halinde dizer.
                  </p>
                </div>

                <div>
                  <div class="ed-label">Yaprak Başına Sayfa</div>
                  <div class="grid grid-cols-2 gap-2">
                    {([2, 4] as const).map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => props.onChangeNUp({ pagesPerSheet: n })}
                        class={`pressable py-2 text-xs font-bold ${
                          props.nupConfig.pagesPerSheet === n ? "btn-ink" : "btn-subtle"
                        }`}
                      >
                        {n}-Up ({n === 2 ? "%50" : "%75"} Tasarruf)
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label class="ed-label" htmlFor="nup-orient">
                    A4 Yönü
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
                    <option value="auto">Otomatik (2-Up Yatay, 4-Up Dikey)</option>
                    <option value="landscape">Yatay A4</option>
                    <option value="portrait">Dikey A4</option>
                  </select>
                </div>

                <div class="grid grid-cols-2 gap-2">
                  <div>
                    <label class="ed-label" htmlFor="nup-margin">
                      Kenar Boşluğu ({props.nupConfig.marginMm} mm)
                    </label>
                    <input
                      id="nup-margin"
                      type="range"
                      min="4"
                      max="24"
                      value={props.nupConfig.marginMm}
                      onInput={(e) =>
                        props.onChangeNUp({
                          marginMm: Number((e.currentTarget as HTMLInputElement).value),
                        })
                      }
                      class="w-full"
                    />
                  </div>
                  <div>
                    <label class="ed-label" htmlFor="nup-gap">
                      Ara Boşluk ({props.nupConfig.gapMm} mm)
                    </label>
                    <input
                      id="nup-gap"
                      type="range"
                      min="2"
                      max="16"
                      value={props.nupConfig.gapMm}
                      onInput={(e) =>
                        props.onChangeNUp({
                          gapMm: Number((e.currentTarget as HTMLInputElement).value),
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
                        drawBorders: (e.currentTarget as HTMLInputElement).checked,
                      })
                    }
                    class="h-4 w-4 accent-current"
                  />
                  <span>Sayfa kenarlarına ince kesim çizgisi ekle</span>
                </label>

                <button
                  type="button"
                  disabled={pages.length === 0 || props.isBusyAction}
                  onClick={props.onExportNUp}
                  class="pressable btn-ink flex w-full items-center justify-center gap-2 py-2.5 text-xs font-bold"
                >
                  {props.isBusyAction ? <IconLoader size={15} /> : <IconDownload size={15} />}
                  <span>{props.nupConfig.pagesPerSheet}-Up A4 PDF İndir</span>
                </button>
              </div>
            ) : (
              /* Official ID Card A4 Arranger */
              <div class="space-y-3.5">
                <div>
                  <h2 class="text-sm font-bold">Resmi Evrak Kimlik Kartı A4 Dizici</h2>
                  <p class="mt-0.5 text-xs" style={{ color: "var(--ink-muted)" }}>
                    T.C. Kimlik, öğrenci kartı veya ehliyetin ön-arka fotoğrafını gerçek
                    ISO/IEC 7810 ID-1 boyutunda (85,6 × 53,98 mm) tek A4'e hizalar.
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
                    <span>{props.idCardConfig.frontDataUrl ? "Ön Yüz Değiştir" : "Ön Yüz Seç"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => backInputRef.current?.click()}
                    class="pressable btn-outline flex flex-col items-center gap-1 py-3 text-xs font-semibold"
                  >
                    <IconUpload size={15} />
                    <span>{props.idCardConfig.backDataUrl ? "Arka Yüz Değiştir" : "Arka Yüz Seç"}</span>
                  </button>
                </div>

                <div>
                  <div class="ed-label">A4 Yerleşimi</div>
                  <div class="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => props.onChangeIdCard({ layout: "stacked" })}
                      class={`pressable py-1.5 text-xs font-semibold ${
                        props.idCardConfig.layout === "stacked" ? "btn-ink" : "btn-subtle"
                      }`}
                    >
                      Alt Alta (Klasik)
                    </button>
                    <button
                      type="button"
                      onClick={() => props.onChangeIdCard({ layout: "side-by-side" })}
                      class={`pressable py-1.5 text-xs font-semibold ${
                        props.idCardConfig.layout === "side-by-side" ? "btn-ink" : "btn-subtle"
                      }`}
                    >
                      Yan Yana
                    </button>
                  </div>
                </div>

                <div>
                  <label class="ed-label" htmlFor="idcard-label">
                    İsteğe Bağlı Üst Başlık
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
                    placeholder="Örn: Kimlik Fotokopisi — Yalnızca Kayıt İçindir"
                  />
                </div>

                <label class="flex cursor-pointer items-center gap-2 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={props.idCardConfig.drawCutMarks}
                    onChange={(e) =>
                      props.onChangeIdCard({
                        drawCutMarks: (e.currentTarget as HTMLInputElement).checked,
                      })
                    }
                    class="h-4 w-4 accent-current"
                  />
                  <span>Köşe kesim işaretleri ve ölçü etiketi ekle</span>
                </label>

                <label class="flex cursor-pointer items-center gap-2 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={props.idCardConfig.enhanceContrast}
                    onChange={(e) =>
                      props.onChangeIdCard({
                        enhanceContrast: (e.currentTarget as HTMLInputElement).checked,
                      })
                    }
                    class="h-4 w-4 accent-current"
                  />
                  <span>Fotokopi için otomatik kontrast iyileştir</span>
                </label>

                <button
                  type="button"
                  disabled={
                    (!props.idCardConfig.frontDataUrl && !props.idCardConfig.backDataUrl) ||
                    props.isBusyAction
                  }
                  onClick={props.onExportIdCard}
                  class="pressable btn-ink flex w-full items-center justify-center gap-2 py-2.5 text-xs font-bold"
                >
                  {props.isBusyAction ? <IconLoader size={15} /> : <IconDownload size={15} />}
                  <span>Kimlik A4 PDF İndir</span>
                </button>
              </div>
            )}
          </>
        )}

        {/* === 6. IMAGE & TEXT CONVERTERS === */}
        {tool === "convert" && (
          <>
            {/* Multi-photo to A4 PDF */}
            <div class="space-y-2.5">
              <div class="flex items-center gap-1.5 text-sm font-bold">
                <IconImage size={15} />
                <span>Defter / Tahta Fotoğrafları → A4 PDF</span>
              </div>
              <p class="text-xs" style={{ color: "var(--ink-muted)" }}>
                Çoklu JPG, PNG veya WebP seç; otomatik A4 kenar boşluğu ve kontrast
                iyileştirmesiyle tek PDF oluştur.
              </p>

              <input
                ref={photosInputRef}
                type="file"
                multiple
                accept="image/png,image/jpeg,image/webp"
                class="hidden"
                onChange={(e) => {
                  const files = Array.from((e.currentTarget as HTMLInputElement).files ?? []);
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
                  onChange={(e) => setPhotoEnhance((e.currentTarget as HTMLInputElement).checked)}
                  class="h-4 w-4 accent-current"
                />
                <span>Otomatik beyaz zemin & kontrast iyileştirme</span>
              </label>

              <label class="flex cursor-pointer items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={photoAppend}
                  onChange={(e) => setPhotoAppend((e.currentTarget as HTMLInputElement).checked)}
                  class="h-4 w-4 accent-current"
                />
                <span>İndirmek yerine mevcut çalışma masasına ekle</span>
              </label>

              <button
                type="button"
                disabled={props.isBusyAction}
                onClick={() => photosInputRef.current?.click()}
                class="pressable btn-ink flex w-full items-center justify-center gap-1.5 py-2 text-xs font-bold"
              >
                <IconUpload size={14} />
                <span>Fotoğrafları Seç ve A4 PDF Yap</span>
              </button>
            </div>

            {/* PDF to High-DPI Image ZIP */}
            <div class="space-y-2.5 border-t pt-4" style={{ borderColor: "var(--border-hairline)" }}>
              <div class="text-sm font-bold">PDF → Yüksek DPI Görsel Dizisi (ZIP)</div>
              <div class="grid grid-cols-2 gap-2">
                <div>
                  <label class="ed-label" htmlFor="zip-fmt">
                    Biçim
                  </label>
                  <select
                    id="zip-fmt"
                    class="ed-input"
                    value={zipFormat}
                    onChange={(e) =>
                      setZipFormat((e.currentTarget as HTMLSelectElement).value as "png" | "jpeg")
                    }
                  >
                    <option value="png">PNG (Kayıpsız)</option>
                    <option value="jpeg">JPG (Kompakt)</option>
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
                      setZipDpi(Number((e.currentTarget as HTMLSelectElement).value))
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
                <span>Tüm Sayfaları ZIP İndir ({pages.length} sayfa)</span>
              </button>
            </div>

            {/* Extract Plain Text & Markdown */}
            <div class="space-y-2.5 border-t pt-4" style={{ borderColor: "var(--border-hairline)" }}>
              <div class="flex items-center gap-1.5 text-sm font-bold">
                <IconFileText size={15} />
                <span>Metin Çıkar (.txt / .md)</span>
              </div>

              <button
                type="button"
                disabled={pages.length === 0 || props.isExtractingText}
                onClick={props.onExtractText}
                class="pressable btn-subtle flex w-full items-center justify-center gap-1.5 py-2 text-xs font-semibold"
              >
                {props.isExtractingText ? <IconLoader size={14} /> : <IconFileText size={14} />}
                <span>
                  {props.isExtractingText ? "Metin çıkarılıyor..." : "Belgedeki Metni Çıkar"}
                </span>
              </button>

              {props.extractedText && (
                <>
                  <textarea
                    readOnly
                    rows={7}
                    value={props.extractedText}
                    aria-label="Çıkarılan PDF metni"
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
                      {copiedText ? <IconCheck size={12} /> : <IconCopy size={12} />}
                      <span>{copiedText ? "Kopyalandı" : "Kopyala"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => props.onDownloadText("txt")}
                      class="pressable btn-subtle py-1.5 text-[11px] font-semibold"
                    >
                      .TXT İndir
                    </button>
                    <button
                      type="button"
                      onClick={() => props.onDownloadText("md")}
                      class="pressable btn-subtle py-1.5 text-[11px] font-semibold"
                    >
                      .MD İndir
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
