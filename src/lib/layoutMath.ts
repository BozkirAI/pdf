import type { NUpConfig, PageNumberingConfig } from "../types/pdf";

/** Standard PDF points per millimeter (72 pt / 25.4 mm) */
export const PT_PER_MM = 72 / 25.4;

/** A4 dimensions in PDF points (210mm x 297mm) */
export const A4_PORTRAIT_PT = {
  width: 210 * PT_PER_MM, // 595.2756 pt
  height: 297 * PT_PER_MM, // 841.8898 pt
};

export const A4_LANDSCAPE_PT = {
  width: A4_PORTRAIT_PT.height,
  height: A4_PORTRAIT_PT.width,
};

/** ISO/IEC 7810 ID-1 physical card dimensions (TC Kimlik, Ehliyet, Öğrenci Kartı): 85.60mm x 53.98mm */
export const ISO_ID1_MM = {
  width: 85.6,
  height: 53.98,
};

export const ISO_ID1_PT = {
  width: ISO_ID1_MM.width * PT_PER_MM,
  height: ISO_ID1_MM.height * PT_PER_MM,
};

export interface RectPt {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface NUpSlotLayout {
  sheetIndex: number;
  slotIndex: number;
  sourceIndex: number;
  cell: RectPt;
  /** Drawn rect inside cell preserving aspect ratio */
  draw: RectPt;
  scale: number;
}

export interface NUpPlan {
  sheetWidthPt: number;
  sheetHeightPt: number;
  cols: number;
  rows: number;
  sheetCount: number;
  slots: NUpSlotLayout[];
}

export function mmToPt(mm: number): number {
  return mm * PT_PER_MM;
}

/**
 * Computes exact A4 grid cells and aspect-ratio-preserving placement
 * for 2-up or 4-up photocopy saving output.
 * Coordinates use PDF bottom-left origin.
 */
export function computeNUpLayout(
  sourcePages: Array<{ widthPt: number; heightPt: number }>,
  config: NUpConfig
): NUpPlan {
  const { pagesPerSheet, orientation, marginMm, gapMm } = config;

  const isLandscape =
    orientation === "landscape" ||
    (orientation === "auto" && pagesPerSheet === 2);

  const sheetWidthPt = isLandscape
    ? A4_LANDSCAPE_PT.width
    : A4_PORTRAIT_PT.width;
  const sheetHeightPt = isLandscape
    ? A4_LANDSCAPE_PT.height
    : A4_PORTRAIT_PT.height;

  const cols = pagesPerSheet === 2 ? (isLandscape ? 2 : 1) : 2;
  const rows = pagesPerSheet === 2 ? (isLandscape ? 1 : 2) : 2;

  const marginPt = Math.max(0, mmToPt(marginMm));
  const gapPt = Math.max(0, mmToPt(gapMm));

  const usableWidth = Math.max(10, sheetWidthPt - marginPt * 2 - gapPt * (cols - 1));
  const usableHeight = Math.max(10, sheetHeightPt - marginPt * 2 - gapPt * (rows - 1));
  const cellWidth = usableWidth / cols;
  const cellHeight = usableHeight / rows;

  const slots: NUpSlotLayout[] = [];
  const sheetCount = Math.ceil(sourcePages.length / pagesPerSheet);

  for (let i = 0; i < sourcePages.length; i++) {
    const sheetIndex = Math.floor(i / pagesPerSheet);
    const slotIndex = i % pagesPerSheet;
    const col = slotIndex % cols;
    const rowFromTop = Math.floor(slotIndex / cols);

    const cellX = marginPt + col * (cellWidth + gapPt);
    // PDF origin is bottom-left, so top row has highest y
    const cellY =
      sheetHeightPt - marginPt - (rowFromTop + 1) * cellHeight - rowFromTop * gapPt;

    const srcW = Math.max(1, sourcePages[i].widthPt);
    const srcH = Math.max(1, sourcePages[i].heightPt);
    const scale = Math.min(cellWidth / srcW, cellHeight / srcH);
    const drawW = srcW * scale;
    const drawH = srcH * scale;

    const drawX = cellX + (cellWidth - drawW) / 2;
    const drawY = cellY + (cellHeight - drawH) / 2;

    slots.push({
      sheetIndex,
      slotIndex,
      sourceIndex: i,
      cell: { x: cellX, y: cellY, width: cellWidth, height: cellHeight },
      draw: { x: drawX, y: drawY, width: drawW, height: drawH },
      scale,
    });
  }

  return {
    sheetWidthPt,
    sheetHeightPt,
    cols,
    rows,
    sheetCount,
    slots,
  };
}

export interface IdCardA4Layout {
  sheetWidthPt: number;
  sheetHeightPt: number;
  front: RectPt;
  back: RectPt;
}

/**
 * Computes exact real-size ISO/IEC 7810 ID-1 (85.6mm x 53.98mm) placement
 * for front and back card photos centered on an A4 portrait sheet.
 */
export function computeIdCardA4Layout(
  layout: "stacked" | "side-by-side"
): IdCardA4Layout {
  const sheetWidthPt = A4_PORTRAIT_PT.width;
  const sheetHeightPt = A4_PORTRAIT_PT.height;
  const cardW = ISO_ID1_PT.width;
  const cardH = ISO_ID1_PT.height;
  const gapPt = mmToPt(14);

  if (layout === "side-by-side") {
    const totalW = cardW * 2 + gapPt;
    const startX = (sheetWidthPt - totalW) / 2;
    const y = (sheetHeightPt - cardH) / 2 + mmToPt(20);
    return {
      sheetWidthPt,
      sheetHeightPt,
      front: { x: startX, y, width: cardW, height: cardH },
      back: { x: startX + cardW + gapPt, y, width: cardW, height: cardH },
    };
  }

  // Stacked vertically (classic official photocopy style)
  const centerX = (sheetWidthPt - cardW) / 2;
  const totalH = cardH * 2 + gapPt;
  const topBlockBottom = (sheetHeightPt - totalH) / 2;
  return {
    sheetWidthPt,
    sheetHeightPt,
    front: { x: centerX, y: topBlockBottom + cardH + gapPt, width: cardW, height: cardH },
    back: { x: centerX, y: topBlockBottom, width: cardW, height: cardH },
  };
}

/**
 * Parses Turkish/international page range expressions like "1-3, 5, 7-9"
 * into sorted, unique 0-based page indices bounded by [0, totalPages - 1].
 */
export function parsePageRanges(input: string, totalPages: number): number[] {
  if (totalPages <= 0) return [];
  const trimmed = input.trim();
  if (!trimmed) return [];

  const result = new Set<number>();
  const parts = trimmed.split(/[,;]+/);

  for (const rawPart of parts) {
    const part = rawPart.trim();
    if (!part) continue;

    const dashMatch = part.match(/^(\d+)\s*[-–]\s*(\d+)$/);
    if (dashMatch) {
      let a = Number.parseInt(dashMatch[1], 10);
      let b = Number.parseInt(dashMatch[2], 10);
      if (a > b) [a, b] = [b, a];
      for (let p = Math.max(1, a); p <= Math.min(totalPages, b); p++) {
        result.add(p - 1);
      }
      continue;
    }

    const single = Number.parseInt(part, 10);
    if (!Number.isNaN(single) && single >= 1 && single <= totalPages) {
      result.add(single - 1);
    }
  }

  return Array.from(result).sort((a, b) => a - b);
}

/**
 * Formats page label for numbering / Bates stamping.
 */
export function formatPageNumberLabel(
  pageIndexZeroBased: number,
  totalPages: number,
  config: PageNumberingConfig
): string {
  const num = config.startNumber + pageIndexZeroBased;
  const prefix = config.prefix.trim();

  if (config.mode === "bates") {
    const padded = String(num).padStart(Math.max(2, config.batesDigits), "0");
    return prefix ? `${prefix}-${padded}` : `BZK-${padded}`;
  }

  if (config.mode === "simple") {
    return prefix ? `${prefix} ${num}` : `${num}`;
  }

  const base = prefix || "Sayfa";
  return `${base} ${num} / ${totalPages}`;
}

/**
 * Computes A4 fit rectangle for an image with margin (mm).
 */
export function computeImageA4Fit(
  imgWidth: number,
  imgHeight: number,
  marginMm = 12
): { sheetWidthPt: number; sheetHeightPt: number; draw: RectPt } {
  const isLandscape = imgWidth > imgHeight * 1.15;
  const sheetWidthPt = isLandscape
    ? A4_LANDSCAPE_PT.width
    : A4_PORTRAIT_PT.width;
  const sheetHeightPt = isLandscape
    ? A4_LANDSCAPE_PT.height
    : A4_PORTRAIT_PT.height;
  const marginPt = mmToPt(marginMm);

  const availW = sheetWidthPt - marginPt * 2;
  const availH = sheetHeightPt - marginPt * 2;
  const scale = Math.min(availW / Math.max(1, imgWidth), availH / Math.max(1, imgHeight));
  const drawW = imgWidth * scale;
  const drawH = imgHeight * scale;

  return {
    sheetWidthPt,
    sheetHeightPt,
    draw: {
      x: (sheetWidthPt - drawW) / 2,
      y: (sheetHeightPt - drawH) / 2,
      width: drawW,
      height: drawH,
    },
  };
}
