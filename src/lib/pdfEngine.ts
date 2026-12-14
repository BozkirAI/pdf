import type {
  ExportOptions,
  IdCardConfig,
  MetadataConfig,
  NUpConfig,
  PageAnnotation,
  PageNumberingConfig,
  RotationDegrees,
  SourceDocument,
  WatermarkConfig,
  WorkspacePage,
} from "../types/pdf";
import {
  A4_PORTRAIT_PT,
  computeIdCardA4Layout,
  computeImageA4Fit,
  computeNUpLayout,
  formatPageNumberLabel,
  mmToPt,
} from "./layoutMath";
import { loadTurkishFonts } from "./fontLoader";

function uid(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}-${Date.now().toString(36)}`;
}

function hexToRgbTuple(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim();
  if (clean.length === 3) {
    const r = Number.parseInt(clean[0] + clean[0], 16) / 255;
    const g = Number.parseInt(clean[1] + clean[1], 16) / 255;
    const b = Number.parseInt(clean[2] + clean[2], 16) / 255;
    return [r, g, b];
  }
  if (clean.length === 6) {
    const r = Number.parseInt(clean.slice(0, 2), 16) / 255;
    const g = Number.parseInt(clean.slice(2, 4), 16) / 255;
    const b = Number.parseInt(clean.slice(4, 6), 16) / 255;
    return [r, g, b];
  }
  return [0, 0, 0];
}

function dataUrlToBytes(dataUrl: string): { bytes: Uint8Array; mime: string } {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) {
    throw new Error("Geçersiz görsel veri biçimi.");
  }
  const mime = match[1];
  const base64 = match[2];
  const bin = atob(base64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return { bytes: out, mime };
}

export async function loadPdfSource(
  bytes: Uint8Array,
  name: string
): Promise<{ source: SourceDocument; pages: WorkspacePage[] }> {
  const { PDFDocument } = await import("pdf-lib");
  const safeBytes = new Uint8Array(bytes);
  const doc = await PDFDocument.load(safeBytes, { ignoreEncryption: true });
  const count = doc.getPageCount();
  const sourceId = uid("src");

  const source: SourceDocument = {
    id: sourceId,
    name,
    size: safeBytes.byteLength,
    bytes: safeBytes,
    pageCount: count,
  };

  const pages: WorkspacePage[] = [];
  for (let i = 0; i < count; i++) {
    const p = doc.getPage(i);
    const { width, height } = p.getSize();
    const rotRaw = ((p.getRotation().angle % 360) + 360) % 360;
    const rotation: RotationDegrees =
      rotRaw === 90 || rotRaw === 180 || rotRaw === 270 ? rotRaw : 0;

    pages.push({
      id: uid("pg"),
      sourceId,
      sourcePageIndex: i,
      sourceName: name,
      widthPt: width,
      heightPt: height,
      rotation,
      selected: false,
      annotations: [],
      redactions: [],
    });
  }

  return { source, pages };
}

export function createBlankWorkspacePage(
  style: "plain" | "lined" | "grid" = "lined"
): WorkspacePage {
  return {
    id: uid("blank"),
    sourceId: null,
    sourcePageIndex: -1,
    sourceName: "Boş Not Sayfası",
    widthPt: A4_PORTRAIT_PT.width,
    heightPt: A4_PORTRAIT_PT.height,
    rotation: 0,
    selected: false,
    blankStyle: style,
    annotations: [],
    redactions: [],
  };
}

/**
 * Converts one or more PNG/JPG data URLs into an A4 PDF byte buffer.
 */
export async function buildImagesToA4Pdf(
  images: Array<{ dataUrl: string; width: number; height: number }>,
  marginMm = 12
): Promise<Uint8Array> {
  const { PDFDocument } = await import("pdf-lib");
  const outDoc = await PDFDocument.create({ updateMetadata: false });

  for (const img of images) {
    const { bytes, mime } = dataUrlToBytes(img.dataUrl);
    const embedded = mime.includes("png")
      ? await outDoc.embedPng(bytes)
      : await outDoc.embedJpg(bytes);

    const fit = computeImageA4Fit(
      img.width || embedded.width,
      img.height || embedded.height,
      marginMm
    );

    const page = outDoc.addPage([fit.sheetWidthPt, fit.sheetHeightPt]);
    page.drawImage(embedded, {
      x: fit.draw.x,
      y: fit.draw.y,
      width: fit.draw.width,
      height: fit.draw.height,
    });
  }

  return outDoc.save();
}

/**
 * Builds the final PDF from the current workbench pages, applying:
 * - Page ordering, merging across multiple sources, rotations, blank note pages
 * - True Pixel Redaction (flattens affected pages to burned high-DPI images with zero text tree)
 * - Turkish-safe annotations (text, date, check, highlight, rect, arrow, PNG signature, PNG stamp)
 * - Header/Footer page numbering or Bates numbering
 * - Diagonal translucent watermark
 * - Metadata scrubbing or custom metadata
 */
export async function buildWorkspacePdf(
  sources: Map<string, SourceDocument>,
  pages: WorkspacePage[],
  numbering: PageNumberingConfig,
  watermark: WatermarkConfig,
  metadata: MetadataConfig,
  options: ExportOptions = { trueRedactionDpi: 216 }
): Promise<Uint8Array> {
  if (pages.length === 0) {
    throw new Error("Dışa aktarılacak en az bir sayfa bulunmalıdır.");
  }

  const [{ PDFDocument, degrees, rgb, LineCapStyle }, fontkitMod, fonts] =
    await Promise.all([
      import("pdf-lib"),
      import("@pdf-lib/fontkit"),
      loadTurkishFonts(),
    ]);

  const fontkit = fontkitMod.default ?? fontkitMod;
  const outDoc = await PDFDocument.create({ updateMetadata: false });
  outDoc.registerFontkit(fontkit as Parameters<typeof outDoc.registerFontkit>[0]);

  const regularFont = await outDoc.embedFont(fonts.regular, { subset: true });
  const boldFont = await outDoc.embedFont(fonts.bold, { subset: true });

  // Cache loaded source PDFDocuments
  const loadedSources = new Map<string, Awaited<ReturnType<typeof PDFDocument.load>>>();

  const getLoadedSource = async (sourceId: string) => {
    const existing = loadedSources.get(sourceId);
    if (existing) return existing;
    const src = sources.get(sourceId);
    if (!src) throw new Error(`Kaynak PDF bulunamadı: ${sourceId}`);
    const loaded = await PDFDocument.load(src.bytes, { ignoreEncryption: true });
    loadedSources.set(sourceId, loaded);
    return loaded;
  };

  for (let i = 0; i < pages.length; i++) {
    const wp = pages[i];
    let outPage: ReturnType<typeof outDoc.addPage>;

    const hasRedactions = wp.redactions.length > 0;
    const isRotated90 = wp.rotation === 90 || wp.rotation === 270;
    const displayW = isRotated90 ? wp.heightPt : wp.widthPt;
    const displayH = isRotated90 ? wp.widthPt : wp.heightPt;

    if (hasRedactions && options.rasterizeRedactedPage) {
      // TRUE PIXEL REDACTION: replace entire page with flattened raster image (zero text stream survives!)
      const burnedBytes = await options.rasterizeRedactedPage(
        wp,
        options.trueRedactionDpi
      );
      const isPng =
        burnedBytes[0] === 0x89 &&
        burnedBytes[1] === 0x50 &&
        burnedBytes[2] === 0x4e &&
        burnedBytes[3] === 0x47;
      const embeddedImg = isPng
        ? await outDoc.embedPng(burnedBytes)
        : await outDoc.embedJpg(burnedBytes);

      outPage = outDoc.addPage([displayW, displayH]);
      outPage.drawImage(embeddedImg, {
        x: 0,
        y: 0,
        width: displayW,
        height: displayH,
      });
    } else if (wp.sourceId === null) {
      // Blank note page (plain, lined, or grid)
      outPage = outDoc.addPage([wp.widthPt, wp.heightPt]);
      if (wp.rotation !== 0) {
        outPage.setRotation(degrees(wp.rotation));
      }
      drawBlankNoteTemplate(outPage, wp.blankStyle ?? "lined", rgb);
    } else {
      const srcDoc = await getLoadedSource(wp.sourceId);
      const [copied] = await outDoc.copyPages(srcDoc, [wp.sourcePageIndex]);
      copied.setRotation(degrees(wp.rotation));
      outPage = outDoc.addPage(copied);

      // Headless / fallback redaction draw if no browser canvas rasterizer was passed
      if (hasRedactions) {
        const { width: pw, height: ph } = outPage.getSize();
        for (const r of wp.redactions) {
          outPage.drawRectangle({
            x: r.x * pw,
            y: ph - (r.y + r.height) * ph,
            width: r.width * pw,
            height: r.height * ph,
            color: rgb(0, 0, 0),
          });
        }
      }
    }

    // Draw annotations on top (coordinates normalized to page box)
    const { width: pageW, height: pageH } = outPage.getSize();
    for (const ann of wp.annotations) {
      await drawAnnotationOnPage(
        outDoc,
        outPage,
        ann,
        pageW,
        pageH,
        regularFont,
        boldFont,
        rgb,
        LineCapStyle
      );
    }

    // Diagonal Watermark
    if (watermark.enabled && watermark.text.trim()) {
      const text = watermark.text.trim();
      const [wr, wg, wb] = hexToRgbTuple(watermark.color);
      const textWidth = boldFont.widthOfTextAtSize(text, watermark.fontSize);
      const rad = (watermark.angle * Math.PI) / 180;
      const cx = pageW / 2;
      const cy = pageH / 2;
      const x = cx - (textWidth / 2) * Math.cos(rad);
      const y = cy - (textWidth / 2) * Math.sin(rad);

      outPage.drawText(text, {
        x,
        y,
        size: watermark.fontSize,
        font: boldFont,
        color: rgb(wr, wg, wb),
        opacity: Math.max(0.04, Math.min(0.8, watermark.opacity)),
        rotate: degrees(watermark.angle),
      });
    }

    // Header / Footer Page Numbering or Bates Numbering
    if (numbering.enabled) {
      const label = formatPageNumberLabel(i, pages.length, numbering);
      const textW = regularFont.widthOfTextAtSize(label, numbering.fontSize);
      const margin = Math.max(12, numbering.marginPt);

      let nx = (pageW - textW) / 2;
      let ny = margin;

      switch (numbering.position) {
        case "bottom-left":
          nx = margin;
          ny = margin;
          break;
        case "bottom-right":
          nx = pageW - margin - textW;
          ny = margin;
          break;
        case "top-center":
          nx = (pageW - textW) / 2;
          ny = pageH - margin - numbering.fontSize;
          break;
        case "top-right":
          nx = pageW - margin - textW;
          ny = pageH - margin - numbering.fontSize;
          break;
        case "bottom-center":
        default:
          nx = (pageW - textW) / 2;
          ny = margin;
          break;
      }

      outPage.drawText(label, {
        x: nx,
        y: ny,
        size: numbering.fontSize,
        font: regularFont,
        color: rgb(0.18, 0.18, 0.18),
      });
    }
  }

  // Metadata handling
  if (metadata.scrubAll) {
    outDoc.setTitle("");
    outDoc.setAuthor("");
    outDoc.setSubject("");
    outDoc.setKeywords([]);
    outDoc.setCreator("");
    outDoc.setProducer("");
    // Remove the Info dictionary reference completely so pdf-lib does not re-emit Producer/Creator/Dates
    const infoRef = outDoc.context.trailerInfo.Info;
    if (infoRef) {
      const infoDict = outDoc.context.lookup(infoRef);
      if (infoDict && "delete" in infoDict && typeof infoDict.delete === "function") {
        const { PDFName } = await import("pdf-lib");
        for (const key of [
          "Title",
          "Author",
          "Subject",
          "Keywords",
          "Creator",
          "Producer",
          "CreationDate",
          "ModDate",
        ]) {
          infoDict.delete(PDFName.of(key));
        }
      }
      delete outDoc.context.trailerInfo.Info;
    }
    return outDoc.save({ updateFieldAppearances: false });
  } else {
    if (metadata.title.trim()) outDoc.setTitle(metadata.title.trim());
    if (metadata.author.trim()) outDoc.setAuthor(metadata.author.trim());
    if (metadata.subject.trim()) outDoc.setSubject(metadata.subject.trim());
    outDoc.setCreator("KonPLR — BozkırEdu PDF Stüdyosu");
    outDoc.setProducer("KonPLR — BozkırEdu PDF Stüdyosu (pdf.bozkiredu.org)");
  }

  return outDoc.save();
}

function drawBlankNoteTemplate(
  page: import("pdf-lib").PDFPage,
  style: "plain" | "lined" | "grid",
  rgb: typeof import("pdf-lib").rgb
) {
  if (style === "plain") return;
  const { width, height } = page.getSize();
  const guide = rgb(0.86, 0.86, 0.86);
  const step = 24;

  for (let y = 48; y < height - 48; y += step) {
    page.drawLine({
      start: { x: 40, y },
      end: { x: width - 40, y },
      thickness: 0.5,
      color: guide,
    });
  }

  if (style === "grid") {
    for (let x = 40; x <= width - 40; x += step) {
      page.drawLine({
        start: { x, y: 48 },
        end: { x, y: height - 48 },
        thickness: 0.5,
        color: guide,
      });
    }
  }
}

async function drawAnnotationOnPage(
  doc: Awaited<ReturnType<typeof import("pdf-lib").PDFDocument.create>>,
  page: ReturnType<Awaited<ReturnType<typeof import("pdf-lib").PDFDocument.create>>["addPage"]>,
  ann: PageAnnotation,
  pageW: number,
  pageH: number,
  regularFont: Awaited<ReturnType<typeof doc.embedFont>>,
  boldFont: Awaited<ReturnType<typeof doc.embedFont>>,
  rgb: typeof import("pdf-lib").rgb,
  LineCapStyle: typeof import("pdf-lib").LineCapStyle
) {
  const [r, g, b] = hexToRgbTuple(ann.color);
  const color = rgb(r, g, b);
  const x = ann.x * pageW;
  const w = ann.width * pageW;
  const h = ann.height * pageH;
  const yTop = pageH - ann.y * pageH;
  const yBottom = yTop - h;

  switch (ann.kind) {
    case "highlight": {
      page.drawRectangle({
        x,
        y: yBottom,
        width: w,
        height: h,
        color,
        opacity: ann.opacity ?? 0.35,
      });
      break;
    }
    case "rect": {
      page.drawRectangle({
        x,
        y: yBottom,
        width: w,
        height: h,
        borderColor: color,
        borderWidth: ann.strokeWidth ?? 2,
      });
      break;
    }
    case "arrow": {
      const startX = x;
      const startY = yTop;
      const endX = (ann.x2 ?? ann.x + ann.width) * pageW;
      const endY = pageH - (ann.y2 ?? ann.y + ann.height) * pageH;
      const stroke = ann.strokeWidth ?? 2.2;

      page.drawLine({
        start: { x: startX, y: startY },
        end: { x: endX, y: endY },
        thickness: stroke,
        color,
        lineCap: LineCapStyle.Round,
      });

      const angle = Math.atan2(endY - startY, endX - startX);
      const headLen = 11;
      const a1 = angle - Math.PI / 6;
      const a2 = angle + Math.PI / 6;
      page.drawLine({
        start: { x: endX, y: endY },
        end: {
          x: endX - headLen * Math.cos(a1),
          y: endY - headLen * Math.sin(a1),
        },
        thickness: stroke,
        color,
        lineCap: LineCapStyle.Round,
      });
      page.drawLine({
        start: { x: endX, y: endY },
        end: {
          x: endX - headLen * Math.cos(a2),
          y: endY - headLen * Math.sin(a2),
        },
        thickness: stroke,
        color,
        lineCap: LineCapStyle.Round,
      });
      break;
    }
    case "check": {
      const stroke = ann.strokeWidth ?? 2.6;
      const p1 = { x: x + w * 0.12, y: yBottom + h * 0.48 };
      const p2 = { x: x + w * 0.42, y: yBottom + h * 0.18 };
      const p3 = { x: x + w * 0.9, y: yBottom + h * 0.86 };
      page.drawLine({
        start: p1,
        end: p2,
        thickness: stroke,
        color,
        lineCap: LineCapStyle.Round,
      });
      page.drawLine({
        start: p2,
        end: p3,
        thickness: stroke,
        color,
        lineCap: LineCapStyle.Round,
      });
      break;
    }
    case "text":
    case "date": {
      const size = ann.fontSize ?? 13;
      const text = ann.text ?? "";
      if (!text.trim()) break;
      const font = ann.kind === "date" ? boldFont : regularFont;
      const lines = text.split("\n");
      lines.forEach((ln, idx) => {
        page.drawText(ln, {
          x,
          y: yTop - size - idx * (size * 1.35),
          size,
          font,
          color,
          maxWidth: Math.max(40, w),
        });
      });
      break;
    }
    case "signature":
    case "stamp": {
      if (!ann.imageDataUrl) break;
      const { bytes, mime } = dataUrlToBytes(ann.imageDataUrl);
      const img = mime.includes("png")
        ? await doc.embedPng(bytes)
        : await doc.embedJpg(bytes);
      page.drawImage(img, {
        x,
        y: yBottom,
        width: w,
        height: h,
        opacity: ann.opacity ?? 1,
      });
      break;
    }
  }
}

/**
 * Splits selected subsets of workspace pages into standalone PDF byte buffers.
 */
export async function splitWorkspacePages(
  sources: Map<string, SourceDocument>,
  pages: WorkspacePage[],
  groups: Array<{ name: string; indices: number[] }>,
  numbering: PageNumberingConfig,
  watermark: WatermarkConfig,
  metadata: MetadataConfig,
  options?: ExportOptions
): Promise<Array<{ name: string; bytes: Uint8Array }>> {
  const results: Array<{ name: string; bytes: Uint8Array }> = [];
  for (const group of groups) {
    const subset = group.indices
      .map((idx) => pages[idx])
      .filter((p): p is WorkspacePage => Boolean(p));
    if (subset.length === 0) continue;
    const bytes = await buildWorkspacePdf(
      sources,
      subset,
      numbering,
      watermark,
      metadata,
      options
    );
    results.push({ name: group.name, bytes });
  }
  return results;
}

/**
 * Arranges an existing PDF into 2-up or 4-up A4 photocopy-saving sheets.
 */
export async function buildNUpPdf(
  inputPdfBytes: Uint8Array,
  config: NUpConfig
): Promise<Uint8Array> {
  const { PDFDocument, rgb } = await import("pdf-lib");
  const srcDoc = await PDFDocument.load(inputPdfBytes, { ignoreEncryption: true });
  const srcPages = srcDoc.getPages();
  if (srcPages.length === 0) {
    throw new Error("N-Up düzeni için kaynak PDF boş olamaz.");
  }

  const outDoc = await PDFDocument.create({ updateMetadata: false });
  const embeddedPages = await outDoc.embedPages(srcPages);

  const dims = embeddedPages.map((ep) => ({
    widthPt: ep.width,
    heightPt: ep.height,
  }));

  const plan = computeNUpLayout(dims, config);

  const sheets: Array<ReturnType<typeof outDoc.addPage>> = [];
  for (let s = 0; s < plan.sheetCount; s++) {
    sheets.push(outDoc.addPage([plan.sheetWidthPt, plan.sheetHeightPt]));
  }

  for (const slot of plan.slots) {
    const sheet = sheets[slot.sheetIndex];
    const embedded = embeddedPages[slot.sourceIndex];

    sheet.drawPage(embedded, {
      x: slot.draw.x,
      y: slot.draw.y,
      xScale: slot.scale,
      yScale: slot.scale,
    });

    if (config.drawBorders) {
      sheet.drawRectangle({
        x: slot.draw.x,
        y: slot.draw.y,
        width: slot.draw.width,
        height: slot.draw.height,
        borderColor: rgb(0.76, 0.76, 0.76),
        borderWidth: 0.6,
      });
    }
  }

  return outDoc.save();
}

/**
 * Builds an official A4 photocopy sheet placing front and back card images
 * at exact physical ISO/IEC 7810 ID-1 dimensions (85.6mm x 53.98mm).
 */
export async function buildIdCardA4Pdf(
  config: IdCardConfig
): Promise<Uint8Array> {
  if (!config.frontDataUrl && !config.backDataUrl) {
    throw new Error("En az ön veya arka kart görseli seçilmelidir.");
  }

  const [{ PDFDocument, rgb }, fontkitMod, fonts] = await Promise.all([
    import("pdf-lib"),
    import("@pdf-lib/fontkit"),
    loadTurkishFonts(),
  ]);

  const fontkit = fontkitMod.default ?? fontkitMod;
  const outDoc = await PDFDocument.create({ updateMetadata: false });
  outDoc.registerFontkit(fontkit as Parameters<typeof outDoc.registerFontkit>[0]);
  const regularFont = await outDoc.embedFont(fonts.regular, { subset: true });

  const layout = computeIdCardA4Layout(config.layout);
  const page = outDoc.addPage([layout.sheetWidthPt, layout.sheetHeightPt]);

  if (config.labelText.trim()) {
    page.drawText(config.labelText.trim(), {
      x: mmToPt(20),
      y: layout.sheetHeightPt - mmToPt(20),
      size: 11,
      font: regularFont,
      color: rgb(0.2, 0.2, 0.2),
    });
  }

  const drawCardSlot = async (
    dataUrl: string | null,
    rect: { x: number; y: number; width: number; height: number },
    caption: string
  ) => {
    if (dataUrl) {
      const { bytes, mime } = dataUrlToBytes(dataUrl);
      const img = mime.includes("png")
        ? await outDoc.embedPng(bytes)
        : await outDoc.embedJpg(bytes);

      // Fit cleanly inside real ISO ID-1 dimensions
      const scale = Math.min(rect.width / img.width, rect.height / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      page.drawImage(img, {
        x: rect.x + (rect.width - dw) / 2,
        y: rect.y + (rect.height - dh) / 2,
        width: dw,
        height: dh,
      });
    }

    if (config.drawCutMarks) {
      const mark = mmToPt(3.5);
      const c = rgb(0.45, 0.45, 0.45);
      page.drawRectangle({
        x: rect.x,
        y: rect.y,
        width: rect.width,
        height: rect.height,
        borderColor: rgb(0.72, 0.72, 0.72),
        borderWidth: 0.5,
      });
      // Corner crop marks
      const corners = [
        [rect.x, rect.y, -1, -1],
        [rect.x + rect.width, rect.y, 1, -1],
        [rect.x, rect.y + rect.height, -1, 1],
        [rect.x + rect.width, rect.y + rect.height, 1, 1],
      ];
      for (const [cx, cy, dx, dy] of corners) {
        page.drawLine({
          start: { x: cx, y: cy },
          end: { x: cx + dx * mark, y: cy },
          thickness: 0.7,
          color: c,
        });
        page.drawLine({
          start: { x: cx, y: cy },
          end: { x: cx, y: cy + dy * mark },
          thickness: 0.7,
          color: c,
        });
      }
      page.drawText(caption, {
        x: rect.x,
        y: rect.y - 12,
        size: 8,
        font: regularFont,
        color: rgb(0.45, 0.45, 0.45),
      });
    }
  };

  await drawCardSlot(config.frontDataUrl, layout.front, "Ön Yüz (85,6 × 53,98 mm)");
  await drawCardSlot(config.backDataUrl, layout.back, "Arka Yüz (85,6 × 53,98 mm)");

  return outDoc.save();
}
