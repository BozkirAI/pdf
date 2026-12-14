import type { JSX } from "preact";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "preact/hooks";
import type {
  IdCardConfig,
  MetadataConfig,
  NUpConfig,
  PageAnnotation,
  PageNumberingConfig,
  RedactionBox,
  ResolvedTheme,
  RotationDegrees,
  SavedSignatureItem,
  SourceDocument,
  WatermarkConfig,
  WorkbenchSnapshot,
  WorkbenchTool,
  WorkspacePage,
} from "../types/pdf";
import { parsePageRanges } from "../lib/layoutMath";
import {
  buildIdCardA4Pdf,
  buildImagesToA4Pdf,
  buildNUpPdf,
  buildWorkspacePdf,
  createBlankWorkspacePage,
  loadPdfSource,
  splitWorkspacePages,
} from "../lib/pdfEngine";
import {
  bundlePdfsAsZip,
  exportPagesAsImageZip,
  extractWorkspaceText,
  rasterizeRedactedPageToPng,
} from "../lib/pdfRenderer";
import {
  formatBytes,
  processImageFile,
  triggerLocalDownload,
} from "../lib/imageTools";
import {
  deleteSignatureItem,
  listSavedSignatures,
  saveSignatureItem,
} from "../lib/signatureDb";
import { ThumbnailRail } from "./ThumbnailRail";
import { PageCanvasStage, type DrawToolMode } from "./PageCanvasStage";
import { InspectorPanel } from "./InspectorPanel";
import { SignaturePadModal } from "./SignaturePadModal";
import {
  IconArrowLeft,
  IconCheck,
  IconDownload,
  IconImage,
  IconLayers,
  IconLoader,
  IconMoon,
  IconPanelLeft,
  IconPenTool,
  IconPrinter,
  IconRedo,
  IconShieldAlert,
  IconSliders,
  IconStamp,
  IconSun,
  IconUndo,
  IconX,
  IconZap,
} from "./Icons";

export interface WorkbenchInitData {
  initialTool: WorkbenchTool;
  initialSources: SourceDocument[];
  initialPages: WorkspacePage[];
  documentName: string;
}

interface WorkbenchProps {
  initData: WorkbenchInitData;
  resolvedTheme: ResolvedTheme;
  lowRam: boolean;
  onToggleTheme: (origin?: { x: number; y: number }) => void;
  onToggleLowRam: () => void;
  onBackHome: () => void;
}

const TOOL_TABS: Array<{
  id: WorkbenchTool;
  label: string;
  shortLabel: string;
  icon: (p: { size?: number; class?: string }) => JSX.Element;
}> = [
  { id: "organize", label: "Düzenle", shortLabel: "Düzenle", icon: IconLayers },
  { id: "annotate", label: "İmzala & Yaz", shortLabel: "İmzala", icon: IconPenTool },
  { id: "redact", label: "Güvenli Sansür", shortLabel: "Sansür", icon: IconShieldAlert },
  { id: "polish", label: "Filigran & Meta", shortLabel: "Filigran", icon: IconStamp },
  { id: "print", label: "Baskı & Kimlik", shortLabel: "Baskı", icon: IconPrinter },
  { id: "convert", label: "Dönüştür", shortLabel: "Dönüştür", icon: IconImage },
];

const DEFAULT_NUMBERING: PageNumberingConfig = {
  enabled: false,
  mode: "page-of-total",
  position: "bottom-center",
  prefix: "Sayfa",
  startNumber: 1,
  batesDigits: 4,
  fontSize: 10,
  marginPt: 22,
};

const DEFAULT_WATERMARK: WatermarkConfig = {
  enabled: false,
  text: "ÖRNEKTİR",
  opacity: 0.16,
  fontSize: 54,
  angle: 38,
  color: "#111111",
};

const DEFAULT_METADATA: MetadataConfig = {
  scrubAll: true,
  title: "",
  author: "",
  subject: "",
};

const DEFAULT_NUP: NUpConfig = {
  pagesPerSheet: 2,
  orientation: "auto",
  marginMm: 10,
  gapMm: 6,
  drawBorders: true,
};

const DEFAULT_IDCARD: IdCardConfig = {
  frontDataUrl: null,
  backDataUrl: null,
  frontName: "",
  backName: "",
  layout: "stacked",
  drawCutMarks: true,
  labelText: "Resmi Evrak Kimlik Fotokopisi",
  enhanceContrast: true,
};

function cloneSnapshot(s: WorkbenchSnapshot): WorkbenchSnapshot {
  return {
    pages: s.pages.map((p) => ({
      ...p,
      annotations: p.annotations.map((a) => ({ ...a })),
      redactions: p.redactions.map((r) => ({ ...r })),
    })),
    numbering: { ...s.numbering },
    watermark: { ...s.watermark },
    metadata: { ...s.metadata },
  };
}

export default function Workbench({
  initData,
  resolvedTheme,
  lowRam,
  onToggleTheme,
  onToggleLowRam,
  onBackHome,
}: WorkbenchProps): JSX.Element {
  const [tool, setTool] = useState<WorkbenchTool>(initData.initialTool);
  const [printSubMode, setPrintSubMode] = useState<"nup" | "idcard">(
    initData.initialPages.length === 0 && initData.initialTool === "print"
      ? "idcard"
      : "nup"
  );

  const [sources, setSources] = useState<Map<string, SourceDocument>>(() => {
    const m = new Map<string, SourceDocument>();
    for (const s of initData.initialSources) m.set(s.id, s);
    return m;
  });

  const [pages, setPages] = useState<WorkspacePage[]>(initData.initialPages);
  const [docName, setDocName] = useState<string>(initData.documentName);
  const [activePageId, setActivePageId] = useState<string | null>(
    initData.initialPages[0]?.id ?? null
  );
  const [zoom, setZoom] = useState(0.75);

  const [numbering, setNumbering] = useState<PageNumberingConfig>(DEFAULT_NUMBERING);
  const [watermark, setWatermark] = useState<WatermarkConfig>(DEFAULT_WATERMARK);
  const [metadata, setMetadata] = useState<MetadataConfig>(DEFAULT_METADATA);
  const [nupConfig, setNupConfig] = useState<NUpConfig>(DEFAULT_NUP);
  const [idCardConfig, setIdCardConfig] = useState<IdCardConfig>(DEFAULT_IDCARD);

  // Annotation & Redaction tool states
  const [drawMode, setDrawMode] = useState<DrawToolMode>("text");
  const [drawColor, setDrawColor] = useState("#111827");
  const [drawFontSize, setDrawFontSize] = useState(14);
  const [trueRedactionDpi, setTrueRedactionDpi] = useState(216);
  const [laserScanActive, setLaserScanActive] = useState(false);
  const [isBurningRedaction, setIsBurningRedaction] = useState(false);

  // Signatures IndexedDB vault
  const [savedSignatures, setSavedSignatures] = useState<SavedSignatureItem[]>([]);
  const [sigModalOpen, setSigModalOpen] = useState(false);
  const [sigModalTab, setSigModalTab] = useState<"signature" | "stamp">("signature");

  // Text extraction
  const [extractedText, setExtractedText] = useState("");
  const [extractedMarkdown, setExtractedMarkdown] = useState("");
  const [isExtractingText, setIsExtractingText] = useState(false);

  // Export button icon morph state
  const [downloadState, setDownloadState] = useState<"idle" | "working" | "done">("idle");
  const [isBusyAction, setIsBusyAction] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Mobile drawers
  const [mobileLeftOpen, setMobileLeftOpen] = useState(false);
  const [mobileRightOpen, setMobileRightOpen] = useState(false);

  // Undo / Redo stacks
  const [past, setPast] = useState<WorkbenchSnapshot[]>([]);
  const [future, setFuture] = useState<WorkbenchSnapshot[]>([]);

  const addFileInputRef = useRef<HTMLInputElement>(null);

  // Sliding active tab pill refs & transform state
  const tabBarRef = useRef<HTMLDivElement>(null);
  const tabBtnRefs = useRef<Map<WorkbenchTool, HTMLButtonElement>>(new Map());
  const [pillGeom, setPillGeom] = useState<{ x: number; w: number }>({ x: 0, w: 0 });

  const announce = useCallback((msg: string) => {
    setStatusMessage(msg);
  }, []);

  useEffect(() => {
    if (!statusMessage) return;
    const t = setTimeout(() => setStatusMessage(null), 4200);
    return () => clearTimeout(t);
  }, [statusMessage]);

  useEffect(() => {
    listSavedSignatures().then(setSavedSignatures).catch(() => {});
  }, []);

  // Measure sliding tab pill cleanly
  const measureTabPill = useCallback(() => {
    const bar = tabBarRef.current;
    const btn = tabBtnRefs.current.get(tool);
    if (!bar || !btn) return;
    const barRect = bar.getBoundingClientRect();
    const btnRect = btn.getBoundingClientRect();
    setPillGeom({
      x: btnRect.left - barRect.left + bar.scrollLeft,
      w: btnRect.width,
    });
  }, [tool]);

  useLayoutEffect(() => {
    measureTabPill();
  }, [measureTabPill]);

  useEffect(() => {
    window.addEventListener("resize", measureTabPill);
    return () => window.removeEventListener("resize", measureTabPill);
  }, [measureTabPill]);

  const activePageIndex = useMemo(() => {
    if (pages.length === 0) return -1;
    const idx = pages.findIndex((p) => p.id === activePageId);
    return idx >= 0 ? idx : 0;
  }, [pages, activePageId]);

  const activePage = activePageIndex >= 0 ? pages[activePageIndex] : null;

  const totalBytes = useMemo(() => {
    let sum = 0;
    for (const src of sources.values()) sum += src.size;
    return sum;
  }, [sources]);

  // History helper
  const pushHistory = useCallback(() => {
    const snap = cloneSnapshot({ pages, numbering, watermark, metadata });
    setPast((prev) => [...prev.slice(-29), snap]);
    setFuture([]);
  }, [pages, numbering, watermark, metadata]);

  const handleUndo = useCallback(() => {
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    const current = cloneSnapshot({ pages, numbering, watermark, metadata });
    setPast((prev) => prev.slice(0, -1));
    setFuture((prev) => [current, ...prev.slice(0, 29)]);
    setPages(previous.pages);
    setNumbering(previous.numbering);
    setWatermark(previous.watermark);
    setMetadata(previous.metadata);
    if (previous.pages.length > 0 && !previous.pages.some((p) => p.id === activePageId)) {
      setActivePageId(previous.pages[0].id);
    }
    announce("Son işlem geri alındı.");
  }, [past, pages, numbering, watermark, metadata, activePageId, announce]);

  const handleRedo = useCallback(() => {
    if (future.length === 0) return;
    const next = future[0];
    const current = cloneSnapshot({ pages, numbering, watermark, metadata });
    setFuture((prev) => prev.slice(1));
    setPast((prev) => [...prev.slice(-29), current]);
    setPages(next.pages);
    setNumbering(next.numbering);
    setWatermark(next.watermark);
    setMetadata(next.metadata);
    announce("İşlem yinelendi.");
  }, [future, pages, numbering, watermark, metadata, announce]);

  // Global keyboard shortcuts (Ctrl+Z / Ctrl+Y)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey) {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA") return;
        if (e.key.toLowerCase() === "z" && !e.shiftKey) {
          e.preventDefault();
          handleUndo();
        } else if (
          e.key.toLowerCase() === "y" ||
          (e.key.toLowerCase() === "z" && e.shiftKey)
        ) {
          e.preventDefault();
          handleRedo();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleUndo, handleRedo]);

  // Append more PDF or image files into current workspace
  const appendFiles = useCallback(
    async (files: File[]) => {
      if (files.length === 0) return;
      setIsBusyAction(true);
      try {
        const newSources = new Map(sources);
        const addedPages: WorkspacePage[] = [];

        for (const file of files) {
          if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
            const buf = new Uint8Array(await file.arrayBuffer());
            const loaded = await loadPdfSource(buf, file.name);
            newSources.set(loaded.source.id, loaded.source);
            addedPages.push(...loaded.pages);
          } else if (file.type.startsWith("image/")) {
            const processed = await processImageFile(file, { enhanceContrast: false });
            const pdfBytes = await buildImagesToA4Pdf([processed], 10);
            const loaded = await loadPdfSource(pdfBytes, file.name);
            newSources.set(loaded.source.id, loaded.source);
            addedPages.push(...loaded.pages);
          }
        }

        if (addedPages.length > 0) {
          pushHistory();
          setSources(newSources);
          setPages((prev) => [...prev, ...addedPages]);
          if (!activePageId) setActivePageId(addedPages[0].id);
          if (docName === "Yeni Çalışma") setDocName(files[0].name);
          announce(`${addedPages.length} yeni sayfa çalışma masasına eklendi.`);
        }
      } catch (err) {
        announce(err instanceof Error ? err.message : "Dosya eklenirken hata oluştu.");
      } finally {
        setIsBusyAction(false);
      }
    },
    [sources, pushHistory, activePageId, docName, announce]
  );

  // Page operations
  const handleRotatePage = (id: string, delta: 90 | 180 | 270 = 90) => {
    pushHistory();
    setPages((prev) =>
      prev.map((p) =>
        p.id === id
          ? { ...p, rotation: (((p.rotation + delta) % 360) as RotationDegrees) }
          : p
      )
    );
  };

  const handleDeletePage = (id: string) => {
    pushHistory();
    setPages((prev) => {
      const next = prev.filter((p) => p.id !== id);
      if (activePageId === id) {
        setActivePageId(next[0]?.id ?? null);
      }
      return next;
    });
  };

  const handleReorder = (fromIndex: number, toIndex: number) => {
    pushHistory();
    setPages((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(fromIndex, 1);
      copy.splice(toIndex, 0, moved);
      return copy;
    });
  };

  const handleInsertBlank = (style: "plain" | "lined" | "grid" = "lined") => {
    pushHistory();
    const blank = createBlankWorkspacePage(style);
    setPages((prev) => {
      const idx = activePageIndex >= 0 ? activePageIndex + 1 : prev.length;
      const next = [...prev];
      next.splice(idx, 0, blank);
      return next;
    });
    setActivePageId(blank.id);
    announce("Yeni boş A4 not sayfası eklendi.");
  };

  // Annotations
  const handleAddAnnotation = (ann: PageAnnotation) => {
    if (!activePage) return;
    pushHistory();
    setPages((prev) =>
      prev.map((p) =>
        p.id === activePage.id
          ? { ...p, annotations: [...p.annotations, ann] }
          : p
      )
    );
  };

  const handleUpdateAnnotation = (annId: string, patch: Partial<PageAnnotation>) => {
    if (!activePage) return;
    setPages((prev) =>
      prev.map((p) =>
        p.id === activePage.id
          ? {
              ...p,
              annotations: p.annotations.map((a) =>
                a.id === annId ? { ...a, ...patch } : a
              ),
            }
          : p
      )
    );
  };

  const handleDeleteAnnotation = (annId: string) => {
    if (!activePage) return;
    pushHistory();
    setPages((prev) =>
      prev.map((p) =>
        p.id === activePage.id
          ? { ...p, annotations: p.annotations.filter((a) => a.id !== annId) }
          : p
      )
    );
  };

  const insertSignatureOrStamp = (item: SavedSignatureItem) => {
    if (!activePage) return;
    const isStamp = item.kind === "stamp";
    handleAddAnnotation({
      id: `ann-${Date.now()}`,
      kind: item.kind,
      x: isStamp ? 0.56 : 0.14,
      y: 0.62,
      width: isStamp ? 0.22 : 0.28,
      height: isStamp ? 0.14 : 0.1,
      color: "#000000",
      imageDataUrl: item.dataUrl,
      opacity: 1,
    });
    setDrawMode("select");
    announce(`${item.name} sayfaya yerleştirildi; sürükleyip konumlandırabilirsin.`);
  };

  const handleSaveAndInsertSig = async (item: SavedSignatureItem) => {
    try {
      await saveSignatureItem(item);
      setSavedSignatures((prev) => [item, ...prev.filter((i) => i.id !== item.id)]);
    } catch {
      // IndexedDB unavailable, still insert
    }
    insertSignatureOrStamp(item);
  };

  const handleDeleteSavedSig = async (id: string) => {
    try {
      await deleteSignatureItem(id);
    } catch {
      // ignore
    }
    setSavedSignatures((prev) => prev.filter((i) => i.id !== id));
  };

  // True Redaction boxes & Permanent Pixel Burn
  const handleAddRedaction = (box: RedactionBox) => {
    if (!activePage) return;
    pushHistory();
    setPages((prev) =>
      prev.map((p) =>
        p.id === activePage.id
          ? { ...p, redactions: [...p.redactions, box] }
          : p
      )
    );
  };

  const handleDeleteRedaction = (boxId: string) => {
    if (!activePage) return;
    pushHistory();
    setPages((prev) =>
      prev.map((p) =>
        p.id === activePage.id
          ? { ...p, redactions: p.redactions.filter((r) => r.id !== boxId) }
          : p
      )
    );
  };

  const handleBurnTrueRedactions = async () => {
    const affected = pages.filter((p) => p.redactions.length > 0);
    if (affected.length === 0) return;

    setIsBurningRedaction(true);
    setLaserScanActive(true);

    try {
      // Let scanner laser sweep visibly across the redacted boxes
      await new Promise((r) => setTimeout(r, lowRam ? 50 : 720));

      const { PDFDocument } = await import("pdf-lib");
      const nextSources = new Map(sources);
      const nextPages: WorkspacePage[] = [];

      for (const p of pages) {
        if (p.redactions.length === 0) {
          nextPages.push(p);
          continue;
        }
        const src = p.sourceId ? nextSources.get(p.sourceId) : undefined;
        const pngBytes = await rasterizeRedactedPageToPng(src, p, trueRedactionDpi);

        // Rebuild a single-page PDF containing ONLY the flattened burned PNG (zero text tree!)
        const rot90 = p.rotation === 90 || p.rotation === 270;
        const w = rot90 ? p.heightPt : p.widthPt;
        const h = rot90 ? p.widthPt : p.heightPt;
        const flatDoc = await PDFDocument.create();
        const emb = await flatDoc.embedPng(pngBytes);
        const flatPage = flatDoc.addPage([w, h]);
        flatPage.drawImage(emb, { x: 0, y: 0, width: w, height: h });
        const flatBytes = await flatDoc.save();

        const loaded = await loadPdfSource(flatBytes, `${p.sourceName} (Sansürlü)`);
        nextSources.set(loaded.source.id, loaded.source);
        nextPages.push({
          ...loaded.pages[0],
          id: p.id, // keep stable id so canvas updates cleanly
          selected: p.selected,
          annotations: p.annotations,
          redactions: [], // permanently burned into pixels!
          trueRedacted: true,
        });
      }

      pushHistory();
      setSources(nextSources);
      setPages(nextPages);
      announce(
        `${affected.length} sayfadaki sansürler ${trueRedactionDpi} DPI piksellere kalıcı yakıldı; metin ağacı tamamen kazındı.`
      );
    } catch (err) {
      announce(err instanceof Error ? err.message : "Piksel sansürü başarısız oldu.");
    } finally {
      setLaserScanActive(false);
      setIsBurningRedaction(false);
    }
  };

  // Export helpers
  const buildCurrentPdfBytes = useCallback(async () => {
    return buildWorkspacePdf(sources, pages, numbering, watermark, metadata, {
      trueRedactionDpi,
      rasterizeRedactedPage: async (page, dpi) => {
        const src = page.sourceId ? sources.get(page.sourceId) : undefined;
        return rasterizeRedactedPageToPng(src, page, dpi);
      },
    });
  }, [sources, pages, numbering, watermark, metadata, trueRedactionDpi]);

  const handleOneClickDownload = async () => {
    if (pages.length === 0) return;
    setDownloadState("working");
    try {
      const bytes = await buildCurrentPdfBytes();
      const base = docName.replace(/\.pdf$/i, "") || "konplr-belge";
      triggerLocalDownload(bytes, `${base}-duzenlenmis.pdf`, "application/pdf");
      setDownloadState("done");
      announce("PDF yerelde oluşturuldu ve indirildi (0 B sunucu trafiği).");
      setTimeout(() => setDownloadState("idle"), 2000);
    } catch (err) {
      setDownloadState("idle");
      announce(err instanceof Error ? err.message : "PDF dışa aktarılamadı.");
    }
  };

  const handleSplitSelected = async () => {
    const indices = pages
      .map((p, i) => (p.selected ? i : -1))
      .filter((i) => i >= 0);
    if (indices.length === 0) return;
    setIsBusyAction(true);
    try {
      const subset = indices.map((i) => pages[i]);
      const bytes = await buildWorkspacePdf(
        sources,
        subset,
        numbering,
        watermark,
        metadata,
        {
          trueRedactionDpi,
          rasterizeRedactedPage: async (page, dpi) => {
            const src = page.sourceId ? sources.get(page.sourceId) : undefined;
            return rasterizeRedactedPageToPng(src, page, dpi);
          },
        }
      );
      triggerLocalDownload(bytes, `ayrilan-${indices.length}-sayfa.pdf`, "application/pdf");
      announce(`${indices.length} seçili sayfa ayrı PDF olarak indirildi.`);
    } finally {
      setIsBusyAction(false);
    }
  };

  const handleSplitRanges = async (rangesExpr: string) => {
    const parts = rangesExpr
      .split(";")
      .map((s) => s.trim())
      .filter(Boolean);
    const groups = parts
      .map((expr, idx) => ({
        name: `bolum-${idx + 1}-(${expr.replace(/[^0-9,-]/g, "")}).pdf`,
        indices: parsePageRanges(expr, pages.length),
      }))
      .filter((g) => g.indices.length > 0);

    if (groups.length === 0) {
      announce("Geçerli bir sayfa aralığı gir (örneğin 1-2; 3-4).");
      return;
    }

    setIsBusyAction(true);
    try {
      const splitFiles = await splitWorkspacePages(
        sources,
        pages,
        groups,
        numbering,
        watermark,
        metadata
      );
      if (splitFiles.length === 1) {
        triggerLocalDownload(splitFiles[0].bytes, splitFiles[0].name, "application/pdf");
      } else {
        const zipBytes = await bundlePdfsAsZip(splitFiles);
        triggerLocalDownload(zipBytes, "bolunmus-pdfler.zip", "application/zip");
      }
      announce(`${splitFiles.length} bölüm başarıyla oluşturuldu.`);
    } finally {
      setIsBusyAction(false);
    }
  };

  const handleSplitEveryPage = async () => {
    if (pages.length === 0) return;
    setIsBusyAction(true);
    try {
      const groups = pages.map((_, idx) => ({
        name: `sayfa-${String(idx + 1).padStart(3, "0")}.pdf`,
        indices: [idx],
      }));
      const splitFiles = await splitWorkspacePages(
        sources,
        pages,
        groups,
        numbering,
        watermark,
        metadata
      );
      const zipBytes = await bundlePdfsAsZip(splitFiles);
      triggerLocalDownload(zipBytes, "tek-sayfalar.zip", "application/zip");
      announce(`${splitFiles.length} sayfa ayrı PDF olarak ZIP içine paketlendi.`);
    } finally {
      setIsBusyAction(false);
    }
  };

  const handleExportNUp = async () => {
    if (pages.length === 0) return;
    setIsBusyAction(true);
    try {
      const baseBytes = await buildCurrentPdfBytes();
      const nupBytes = await buildNUpPdf(baseBytes, nupConfig);
      triggerLocalDownload(
        nupBytes,
        `konplr-${nupConfig.pagesPerSheet}up-a4.pdf`,
        "application/pdf"
      );
      announce(`${nupConfig.pagesPerSheet}-Up fotokopi tasarruf A4 PDF indirildi.`);
    } finally {
      setIsBusyAction(false);
    }
  };

  const handlePickIdCardImage = async (side: "front" | "back", file: File) => {
    try {
      const processed = await processImageFile(file, {
        enhanceContrast: idCardConfig.enhanceContrast,
      });
      setIdCardConfig((prev) =>
        side === "front"
          ? { ...prev, frontDataUrl: processed.dataUrl, frontName: file.name }
          : { ...prev, backDataUrl: processed.dataUrl, backName: file.name }
      );
    } catch (err) {
      announce(err instanceof Error ? err.message : "Kart görseli yüklenemedi.");
    }
  };

  const handleExportIdCard = async () => {
    setIsBusyAction(true);
    try {
      const bytes = await buildIdCardA4Pdf(idCardConfig);
      triggerLocalDownload(bytes, "kimlik-karti-a4-gercek-boyut.pdf", "application/pdf");
      announce("Gerçek ISO boyutlu Kimlik Kartı A4 PDF indirildi.");
    } catch (err) {
      announce(err instanceof Error ? err.message : "Kimlik PDF oluşturulamadı.");
    } finally {
      setIsBusyAction(false);
    }
  };

  const handlePhotosToA4Pdf = async (
    files: File[],
    enhanceContrast: boolean,
    appendToWorkspace: boolean
  ) => {
    setIsBusyAction(true);
    try {
      const processedList = [];
      for (const f of files) {
        processedList.push(await processImageFile(f, { enhanceContrast }));
      }
      const pdfBytes = await buildImagesToA4Pdf(processedList, 12);
      if (appendToWorkspace) {
        const loaded = await loadPdfSource(pdfBytes, `Fotograflar-${files.length}-sayfa.pdf`);
        pushHistory();
        setSources((prev) => new Map(prev).set(loaded.source.id, loaded.source));
        setPages((prev) => [...prev, ...loaded.pages]);
        if (!activePageId) setActivePageId(loaded.pages[0]?.id ?? null);
        announce(`${files.length} fotoğraf A4 PDF olarak masaya eklendi.`);
      } else {
        triggerLocalDownload(pdfBytes, "defter-fotograflari-a4.pdf", "application/pdf");
        announce(`${files.length} fotoğraftan A4 PDF oluşturuldu ve indirildi.`);
      }
    } finally {
      setIsBusyAction(false);
    }
  };

  const handleExportImageZip = async (format: "png" | "jpeg", dpi: number) => {
    if (pages.length === 0) return;
    setIsBusyAction(true);
    try {
      const zipBytes = await exportPagesAsImageZip(sources, pages, format, dpi);
      triggerLocalDownload(
        zipBytes,
        `sayfalar-${dpi}dpi-${format}.zip`,
        "application/zip"
      );
      announce(`${pages.length} sayfa ${dpi} DPI ${format.toUpperCase()} ZIP olarak indirildi.`);
    } finally {
      setIsBusyAction(false);
    }
  };

  const handleExtractText = async () => {
    if (pages.length === 0) return;
    setIsExtractingText(true);
    try {
      const { plainText, markdown } = await extractWorkspaceText(sources, pages);
      setExtractedText(plainText);
      setExtractedMarkdown(markdown);
      announce("Tüm sayfalardan metin çıkarıldı.");
    } finally {
      setIsExtractingText(false);
    }
  };

  return (
    <div class="flex h-dvh flex-col overflow-hidden">
      <input
        ref={addFileInputRef}
        type="file"
        multiple
        accept=".pdf,application/pdf,image/png,image/jpeg,image/webp"
        class="hidden"
        onChange={(e) => {
          const input = e.currentTarget as HTMLInputElement;
          const files = Array.from(input.files ?? []);
          if (files.length > 0) appendFiles(files);
          input.value = "";
        }}
      />

      {/* WORKBENCH TOP TOOLBAR */}
      <header
        class="glass-header z-30 flex shrink-0 flex-wrap items-center justify-between gap-2 border-b px-3 py-2"
        style={{ borderColor: "var(--border-hairline)" }}
      >
        {/* Left: Back + Open Doc Info */}
        <div class="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={onBackHome}
            aria-label="Ana araç merkezine dön"
            class="pressable btn-subtle flex h-8 w-8 shrink-0 items-center justify-center"
            title="Ana ekran"
          >
            <IconArrowLeft size={15} />
          </button>

          <button
            type="button"
            onClick={() => setMobileLeftOpen((v) => !v)}
            aria-label="Sayfa şeridini aç/kapat"
            class="pressable btn-subtle flex h-8 w-8 shrink-0 items-center justify-center md:hidden"
          >
            <IconPanelLeft size={15} />
          </button>

          <div class="min-w-0">
            <div class="truncate text-xs font-bold sm:max-w-[190px] sm:text-sm" title={docName}>
              {docName}
            </div>
            <div class="font-mono-code text-[10px] tabular-nums" style={{ color: "var(--ink-muted)" }}>
              {pages.length} sayfa · {formatBytes(totalBytes)} · %100 Yerel
            </div>
          </div>
        </div>

        {/* Center: Shared Sliding Pill Tool Mode Tabs */}
        <div
          ref={tabBarRef}
          role="tablist"
          aria-label="PDF çalışma araçları"
          class="relative order-3 flex w-full items-center gap-0.5 overflow-x-auto rounded-lg border p-1 thin-scroll xl:order-2 xl:w-auto"
          style={{
            borderColor: "var(--border-hairline)",
            backgroundColor: "var(--surface-subtle)",
          }}
        >
          {pillGeom.w > 0 && (
            <div
              aria-hidden="true"
              class="tab-pill-indicator"
              style={{
                width: `${pillGeom.w}px`,
                transform: `translateX(${pillGeom.x}px)`,
              }}
            />
          )}
          {TOOL_TABS.map((t) => {
            const active = tool === t.id;
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                ref={(el) => {
                  if (el) tabBtnRefs.current.set(t.id, el);
                }}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTool(t.id)}
                class="relative z-10 inline-flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors"
                style={{
                  color: active ? "var(--inv-ink)" : "var(--ink-secondary)",
                }}
              >
                <Icon size={14} />
                <span class="hidden sm:inline">{t.label}</span>
                <span class="sm:hidden">{t.shortLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Right: Undo/Redo, Low-RAM, Theme, One-Click Download */}
        <div class="order-2 flex items-center gap-1.5 xl:order-3">
          <button
            type="button"
            disabled={past.length === 0}
            onClick={handleUndo}
            aria-label="Geri al (Ctrl+Z)"
            title="Geri al (Ctrl+Z)"
            class="pressable btn-subtle flex h-8 w-8 items-center justify-center"
          >
            <IconUndo size={14} />
          </button>
          <button
            type="button"
            disabled={future.length === 0}
            onClick={handleRedo}
            aria-label="Yinele (Ctrl+Y)"
            title="Yinele (Ctrl+Y)"
            class="pressable btn-subtle flex h-8 w-8 items-center justify-center"
          >
            <IconRedo size={14} />
          </button>

          <button
            type="button"
            onClick={onToggleLowRam}
            aria-pressed={lowRam}
            aria-label="Düşük RAM / Animasyonsuz mod"
            title={lowRam ? "Düşük RAM modu açık" : "Animasyonsuz / Düşük RAM modu"}
            class={`pressable hidden h-8 w-8 items-center justify-center sm:flex ${
              lowRam ? "btn-ink" : "btn-subtle"
            }`}
          >
            <IconZap size={14} />
          </button>

          <button
            type="button"
            onClick={(e) => onToggleTheme({ x: e.clientX, y: e.clientY })}
            aria-label={resolvedTheme === "dark" ? "Aydınlık tema" : "Koyu tema"}
            class="pressable btn-subtle flex h-8 w-8 items-center justify-center"
          >
            {resolvedTheme === "dark" ? <IconSun size={14} /> : <IconMoon size={14} />}
          </button>

          <button
            type="button"
            onClick={() => setMobileRightOpen((v) => !v)}
            aria-label="Araç ayarlarını aç/kapat"
            class="pressable btn-subtle flex h-8 w-8 items-center justify-center md:hidden"
          >
            <IconSliders size={14} />
          </button>

          {/* One-Click Download Button with Icon Morph */}
          <button
            type="button"
            disabled={pages.length === 0 || downloadState === "working"}
            onClick={handleOneClickDownload}
            class="pressable btn-ink inline-flex h-8 items-center gap-1.5 px-3 text-xs font-bold"
          >
            <span class="icon-morph" aria-hidden="true">
              <span class="icon-morph-layer" data-active={String(downloadState === "idle")}>
                <IconDownload size={14} />
              </span>
              <span class="icon-morph-layer" data-active={String(downloadState === "working")}>
                <IconLoader size={14} />
              </span>
              <span class="icon-morph-layer" data-active={String(downloadState === "done")}>
                <IconCheck size={14} />
              </span>
            </span>
            <span class="hidden sm:inline">
              {downloadState === "done"
                ? "İndirildi"
                : downloadState === "working"
                  ? "Hazırlanıyor..."
                  : "Tek Tıkla İndir"}
            </span>
          </button>
        </div>
      </header>

      {/* Live Status Toast / ARIA Live Region */}
      <div aria-live="polite" class="sr-only">
        {statusMessage ?? ""}
      </div>
      {statusMessage && (
        <div
          class="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-lg border px-4 py-2 text-xs font-semibold shadow-lg"
          style={{
            backgroundColor: "var(--inv-bg)",
            color: "var(--inv-ink)",
            borderColor: "var(--border-strong)",
          }}
        >
          {statusMessage}
        </div>
      )}

      {/* WORKBENCH 3-PANE LAYOUT */}
      <div class="relative grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[192px_minmax(0,1fr)_268px] lg:grid-cols-[236px_minmax(0,1fr)_320px]">
        {/* Left: Thumbnails Strip (Desktop/Tablet static, Mobile slide drawer) */}
        <div
          class={`${
            mobileLeftOpen
              ? "fixed inset-y-0 start-0 z-40 w-64 shadow-2xl"
              : "hidden"
          } min-h-0 md:static md:block md:w-auto md:shadow-none`}
        >
          {mobileLeftOpen && (
            <div class="flex justify-end border-b p-2 md:hidden" style={{ backgroundColor: "var(--surface-page)", borderColor: "var(--border-hairline)" }}>
              <button
                type="button"
                onClick={() => setMobileLeftOpen(false)}
                aria-label="Sayfa şeridini kapat"
                class="btn-subtle flex h-7 w-7 items-center justify-center"
              >
                <IconX size={14} />
              </button>
            </div>
          )}
          <ThumbnailRail
            pages={pages}
            sources={sources}
            activePageId={activePage?.id ?? null}
            lowRam={lowRam}
            onSelectActive={(id) => {
              setActivePageId(id);
              setMobileLeftOpen(false);
            }}
            onToggleCheck={(id) =>
              setPages((prev) =>
                prev.map((p) => (p.id === id ? { ...p, selected: !p.selected } : p))
              )
            }
            onRotatePage={handleRotatePage}
            onDeletePage={handleDeletePage}
            onReorder={handleReorder}
            onAddFiles={() => addFileInputRef.current?.click()}
            onInsertBlank={() => handleInsertBlank("lined")}
          />
        </div>

        {/* Center: Zoomable Live PDF Page Canvas */}
        <main class="min-h-0 min-w-0">
          <PageCanvasStage
            tool={tool}
            printSubMode={printSubMode}
            pages={pages}
            activePageIndex={activePageIndex}
            sources={sources}
            zoom={zoom}
            drawMode={drawMode}
            drawColor={drawColor}
            drawFontSize={drawFontSize}
            numbering={numbering}
            watermark={watermark}
            nupConfig={nupConfig}
            idCardConfig={idCardConfig}
            laserScanActive={laserScanActive}
            lowRam={lowRam}
            onZoomChange={setZoom}
            onSelectPageIndex={(idx) => {
              if (pages[idx]) setActivePageId(pages[idx].id);
            }}
            onRotateActive={() => {
              if (activePage) handleRotatePage(activePage.id, 90);
            }}
            onAddAnnotation={handleAddAnnotation}
            onUpdateAnnotation={handleUpdateAnnotation}
            onDeleteAnnotation={handleDeleteAnnotation}
            onAddRedaction={handleAddRedaction}
            onDeleteRedaction={handleDeleteRedaction}
          />
        </main>

        {/* Right: Precision Inspector Panel */}
        <div
          class={`${
            mobileRightOpen
              ? "fixed inset-y-0 end-0 z-40 w-80 max-w-[90vw] shadow-2xl"
              : "hidden"
          } min-h-0 md:static md:block md:w-auto md:shadow-none`}
        >
          {mobileRightOpen && (
            <div class="flex justify-between border-b px-3 py-2 md:hidden" style={{ backgroundColor: "var(--surface-page)", borderColor: "var(--border-hairline)" }}>
              <span class="text-xs font-bold">Araç Ayarları</span>
              <button
                type="button"
                onClick={() => setMobileRightOpen(false)}
                aria-label="Ayarlar panelini kapat"
                class="btn-subtle flex h-7 w-7 items-center justify-center"
              >
                <IconX size={14} />
              </button>
            </div>
          )}
          <InspectorPanel
            tool={tool}
            pages={pages}
            activePage={activePage}
            activePageIndex={activePageIndex}
            onSelectRange={(expr) => {
              const indices = new Set(parsePageRanges(expr, pages.length));
              setPages((prev) =>
                prev.map((p, idx) => ({ ...p, selected: indices.has(idx) }))
              );
              announce(`${indices.size} sayfa seçildi.`);
            }}
            onSelectPreset={(kind) => {
              setPages((prev) =>
                prev.map((p, idx) => ({
                  ...p,
                  selected:
                    kind === "all"
                      ? true
                      : kind === "none"
                        ? false
                        : kind === "odd"
                          ? (idx + 1) % 2 === 1
                          : (idx + 1) % 2 === 0,
                }))
              );
            }}
            onRotateSelected={(deg) => {
              pushHistory();
              const hasSel = pages.some((p) => p.selected);
              setPages((prev) =>
                prev.map((p) =>
                  (hasSel ? p.selected : p.id === activePage?.id)
                    ? { ...p, rotation: (((p.rotation + deg) % 360) as RotationDegrees) }
                    : p
                )
              );
            }}
            onDeleteSelected={() => {
              pushHistory();
              setPages((prev) => {
                const next = prev.filter((p) => !p.selected);
                if (!next.some((p) => p.id === activePageId)) {
                  setActivePageId(next[0]?.id ?? null);
                }
                return next;
              });
              announce("Seçili sayfalar kaldırıldı.");
            }}
            onInsertBlankPage={handleInsertBlank}
            onSplitSelected={handleSplitSelected}
            onSplitRanges={handleSplitRanges}
            onSplitEveryPage={handleSplitEveryPage}
            drawMode={drawMode}
            drawColor={drawColor}
            drawFontSize={drawFontSize}
            savedSignatures={savedSignatures}
            onSetDrawMode={setDrawMode}
            onSetDrawColor={setDrawColor}
            onSetDrawFontSize={setDrawFontSize}
            onOpenSignatureModal={(tab) => {
              setSigModalTab(tab);
              setSigModalOpen(true);
            }}
            onQuickInsertSaved={insertSignatureOrStamp}
            onClearActiveAnnotations={() => {
              if (!activePage) return;
              pushHistory();
              setPages((prev) =>
                prev.map((p) => (p.id === activePage.id ? { ...p, annotations: [] } : p))
              );
            }}
            trueRedactionDpi={trueRedactionDpi}
            isBurningRedaction={isBurningRedaction}
            onSetRedactionDpi={setTrueRedactionDpi}
            onBurnTrueRedactions={handleBurnTrueRedactions}
            onClearActiveRedactions={() => {
              if (!activePage) return;
              pushHistory();
              setPages((prev) =>
                prev.map((p) => (p.id === activePage.id ? { ...p, redactions: [] } : p))
              );
            }}
            numbering={numbering}
            watermark={watermark}
            metadata={metadata}
            onChangeNumbering={(patch) => {
              pushHistory();
              setNumbering((prev) => ({ ...prev, ...patch }));
            }}
            onChangeWatermark={(patch) => {
              pushHistory();
              setWatermark((prev) => ({ ...prev, ...patch }));
            }}
            onChangeMetadata={(patch) => {
              pushHistory();
              setMetadata((prev) => ({ ...prev, ...patch }));
            }}
            printSubMode={printSubMode}
            nupConfig={nupConfig}
            idCardConfig={idCardConfig}
            isBusyAction={isBusyAction}
            onSetPrintSubMode={setPrintSubMode}
            onChangeNUp={(patch) => setNupConfig((prev) => ({ ...prev, ...patch }))}
            onExportNUp={handleExportNUp}
            onChangeIdCard={(patch) => setIdCardConfig((prev) => ({ ...prev, ...patch }))}
            onPickIdCardImage={handlePickIdCardImage}
            onExportIdCard={handleExportIdCard}
            extractedText={extractedText}
            extractedMarkdown={extractedMarkdown}
            isExtractingText={isExtractingText}
            onPhotosToA4Pdf={handlePhotosToA4Pdf}
            onExportImageZip={handleExportImageZip}
            onExtractText={handleExtractText}
            onDownloadText={(fmt) => {
              const content = fmt === "md" ? extractedMarkdown : extractedText;
              const mime = fmt === "md" ? "text/markdown;charset=utf-8" : "text/plain;charset=utf-8";
              triggerLocalDownload(content, `cikarilan-metin.${fmt}`, mime);
            }}
          />
        </div>
      </div>

      {/* Signature & Corporate Stamp Modal */}
      <SignaturePadModal
        isOpen={sigModalOpen}
        initialTab={sigModalTab}
        savedItems={savedSignatures}
        onClose={() => setSigModalOpen(false)}
        onSaveAndInsert={handleSaveAndInsertSig}
        onInsertExisting={insertSignatureOrStamp}
        onDeleteSaved={handleDeleteSavedSig}
      />
    </div>
  );
}
