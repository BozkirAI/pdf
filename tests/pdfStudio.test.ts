import { beforeAll, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { PDFDocument } from "pdf-lib";
import { setFontBytesProvider } from "../src/lib/fontLoader";
import {
  A4_LANDSCAPE_PT,
  A4_PORTRAIT_PT,
  ISO_ID1_PT,
  computeIdCardA4Layout,
  computeImageA4Fit,
  computeNUpLayout,
  formatPageNumberLabel,
  parsePageRanges,
} from "../src/lib/layoutMath";
import { generateTurkishSamplePdf } from "../src/lib/samplePdf";
import {
  buildIdCardA4Pdf,
  buildNUpPdf,
  buildWorkspacePdf,
  createBlankWorkspacePage,
  loadPdfSource,
  splitWorkspacePages,
} from "../src/lib/pdfEngine";
import type {
  MetadataConfig,
  PageNumberingConfig,
  SourceDocument,
  WatermarkConfig,
} from "../src/types/pdf";

// Tiny valid 1x1 black PNG for image/redaction/ID card unit tests
const TINY_PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
const TINY_PNG_DATA_URL = `data:image/png;base64,${TINY_PNG_BASE64}`;
const TINY_PNG_BYTES = new Uint8Array(Buffer.from(TINY_PNG_BASE64, "base64"));

const BASE_NUMBERING: PageNumberingConfig = {
  enabled: false,
  mode: "page-of-total",
  position: "bottom-center",
  prefix: "Sayfa",
  startNumber: 1,
  batesDigits: 4,
  fontSize: 10,
  marginPt: 22,
};

const BASE_WATERMARK: WatermarkConfig = {
  enabled: false,
  text: "ÖRNEKTİR",
  opacity: 0.16,
  fontSize: 48,
  angle: 38,
  color: "#111111",
};

const CLEAN_METADATA: MetadataConfig = {
  scrubAll: true,
  title: "",
  author: "",
  subject: "",
};

beforeAll(() => {
  setFontBytesProvider(async (filename) => {
    const p = resolve(process.cwd(), "public", "fonts", filename);
    return new Uint8Array(readFileSync(p));
  });
});

describe("Layout Math — N-Up, ID Card ISO-7810 & Page Ranges", () => {
  it("computes 2-up landscape A4 layout with non-overlapping cells and preserved aspect ratio", () => {
    const pages = Array.from({ length: 4 }, () => ({
      widthPt: A4_PORTRAIT_PT.width,
      heightPt: A4_PORTRAIT_PT.height,
    }));
    const plan = computeNUpLayout(pages, {
      pagesPerSheet: 2,
      orientation: "auto",
      marginMm: 10,
      gapMm: 6,
      drawBorders: true,
    });

    expect(plan.sheetCount).toBe(2);
    expect(plan.cols).toBe(2);
    expect(plan.rows).toBe(1);
    expect(plan.sheetWidthPt).toBeCloseTo(A4_LANDSCAPE_PT.width, 1);
    expect(plan.sheetHeightPt).toBeCloseTo(A4_LANDSCAPE_PT.height, 1);
    expect(plan.slots).toHaveLength(4);

    // Slot 0 and Slot 1 on Sheet 0 must not overlap horizontally
    const [s0, s1] = plan.slots;
    expect(s0.sheetIndex).toBe(0);
    expect(s1.sheetIndex).toBe(0);
    expect(s0.cell.x + s0.cell.width).toBeLessThan(s1.cell.x);

    // Aspect ratio of drawn page matches portrait A4
    const origRatio = A4_PORTRAIT_PT.width / A4_PORTRAIT_PT.height;
    const drawRatio = s0.draw.width / s0.draw.height;
    expect(drawRatio).toBeCloseTo(origRatio, 4);
  });

  it("computes 4-up portrait A4 layout putting 4 pages on 1 sheet", () => {
    const pages = Array.from({ length: 5 }, () => ({
      widthPt: A4_PORTRAIT_PT.width,
      heightPt: A4_PORTRAIT_PT.height,
    }));
    const plan = computeNUpLayout(pages, {
      pagesPerSheet: 4,
      orientation: "auto",
      marginMm: 8,
      gapMm: 6,
      drawBorders: true,
    });

    expect(plan.sheetCount).toBe(2);
    expect(plan.cols).toBe(2);
    expect(plan.rows).toBe(2);
    expect(plan.sheetWidthPt).toBeCloseTo(A4_PORTRAIT_PT.width, 1);
    // Top row Y must be higher than bottom row Y (PDF bottom-left origin)
    expect(plan.slots[0].cell.y).toBeGreaterThan(plan.slots[2].cell.y);
  });

  it("computes exact ISO/IEC 7810 ID-1 (85.6mm x 53.98mm) placement on A4", () => {
    const stacked = computeIdCardA4Layout("stacked");
    expect(stacked.front.width).toBeCloseTo(ISO_ID1_PT.width, 2);
    expect(stacked.front.height).toBeCloseTo(ISO_ID1_PT.height, 2);
    expect(stacked.back.width).toBeCloseTo(ISO_ID1_PT.width, 2);
    expect(stacked.front.y).toBeGreaterThan(stacked.back.y + stacked.back.height);

    const sideBySide = computeIdCardA4Layout("side-by-side");
    expect(sideBySide.back.x).toBeGreaterThan(
      sideBySide.front.x + sideBySide.front.width
    );
  });

  it("parses page range expressions safely and removes duplicates/out-of-bounds", () => {
    expect(parsePageRanges("1-3, 5, 2, 99, 0", 6)).toEqual([0, 1, 2, 4]);
    expect(parsePageRanges("4-2", 5)).toEqual([1, 2, 3]);
    expect(parsePageRanges("", 5)).toEqual([]);
  });

  it("formats Turkish page numbers and Bates stamping accurately", () => {
    expect(
      formatPageNumberLabel(0, 12, { ...BASE_NUMBERING, mode: "page-of-total" })
    ).toBe("Sayfa 1 / 12");
    expect(
      formatPageNumberLabel(2, 12, {
        ...BASE_NUMBERING,
        mode: "bates",
        prefix: "BZK",
        startNumber: 1,
        batesDigits: 4,
      })
    ).toBe("BZK-0003");
    expect(
      formatPageNumberLabel(4, 12, {
        ...BASE_NUMBERING,
        mode: "simple",
        prefix: "",
        startNumber: 10,
      })
    ).toBe("14");
  });

  it("fits landscape images onto landscape A4 with clean margins", () => {
    const fit = computeImageA4Fit(1600, 900, 12);
    expect(fit.sheetWidthPt).toBeGreaterThan(fit.sheetHeightPt);
    expect(fit.draw.width / fit.draw.height).toBeCloseTo(1600 / 900, 3);
  });
});

describe("PDF Engine — Sample Generation, Merge, Split, Rotate, Scrub, Numbering & N-Up", () => {
  it("generates the 4-page Turkish and English sample PDFs with valid structure and metadata", async () => {
    const trBytes = await generateTurkishSamplePdf("tr");
    expect(trBytes.byteLength).toBeGreaterThan(10_000);
    const trDoc = await PDFDocument.load(trBytes);
    expect(trDoc.getPageCount()).toBe(4);
    expect(trDoc.getTitle()).toContain("BozkırEdu");
    expect(trDoc.getAuthor()).toContain("Deniz Çınar Güven");

    const enBytes = await generateTurkishSamplePdf("en");
    expect(enBytes.byteLength).toBeGreaterThan(10_000);
    const enDoc = await PDFDocument.load(enBytes);
    expect(enDoc.getPageCount()).toBe(4);
    expect(enDoc.getTitle()).toContain("Sample Study Notes");
  });

  it("merges multiple PDFs + blank page, reorders, and applies 90/180/270 rotations", async () => {
    const sampleA = await generateTurkishSamplePdf();
    const docB = await PDFDocument.create();
    docB.addPage([A4_PORTRAIT_PT.width, A4_PORTRAIT_PT.height]);
    const bytesB = await docB.save();

    const loadedA = await loadPdfSource(sampleA, "ornek-a.pdf");
    const loadedB = await loadPdfSource(bytesB, "tek-sayfa-b.pdf");
    const blank = createBlankWorkspacePage("grid");

    const sources = new Map<string, SourceDocument>([
      [loadedA.source.id, loadedA.source],
      [loadedB.source.id, loadedB.source],
    ]);

    // Reorder: B first, then page 4 of A rotated 90°, then blank page rotated 180°, then page 1 of A rotated 270°
    const arranged = [
      loadedB.pages[0],
      { ...loadedA.pages[3], rotation: 90 as const },
      { ...blank, rotation: 180 as const },
      { ...loadedA.pages[0], rotation: 270 as const },
    ];

    const mergedBytes = await buildWorkspacePdf(
      sources,
      arranged,
      BASE_NUMBERING,
      BASE_WATERMARK,
      CLEAN_METADATA
    );

    const mergedDoc = await PDFDocument.load(mergedBytes);
    expect(mergedDoc.getPageCount()).toBe(4);
    expect(mergedDoc.getPage(0).getRotation().angle).toBe(0);
    expect(mergedDoc.getPage(1).getRotation().angle).toBe(90);
    expect(mergedDoc.getPage(2).getRotation().angle).toBe(180);
    expect(mergedDoc.getPage(3).getRotation().angle).toBe(270);
  });

  it("splits workspace pages into multiple standalone PDF files by range groups", async () => {
    const sample = await generateTurkishSamplePdf();
    const loaded = await loadPdfSource(sample, "ornek.pdf");
    const sources = new Map([[loaded.source.id, loaded.source]]);

    const splits = await splitWorkspacePages(
      sources,
      loaded.pages,
      [
        { name: "bolum-1.pdf", indices: [0, 1] },
        { name: "bolum-2.pdf", indices: [2, 3] },
      ],
      BASE_NUMBERING,
      BASE_WATERMARK,
      CLEAN_METADATA
    );

    expect(splits).toHaveLength(2);
    const d1 = await PDFDocument.load(splits[0].bytes);
    const d2 = await PDFDocument.load(splits[1].bytes);
    expect(d1.getPageCount()).toBe(2);
    expect(d2.getPageCount()).toBe(2);
  });

  it("scrubs all sensitive metadata fields when scrubAll is enabled", async () => {
    const sample = await generateTurkishSamplePdf();
    const loaded = await loadPdfSource(sample, "meta-test.pdf");
    const sources = new Map([[loaded.source.id, loaded.source]]);

    const scrubbed = await buildWorkspacePdf(
      sources,
      loaded.pages,
      BASE_NUMBERING,
      BASE_WATERMARK,
      { scrubAll: true, title: "Ignored", author: "Ignored", subject: "Ignored" }
    );

    const parsed = await PDFDocument.load(scrubbed, { updateMetadata: false });
    expect(parsed.getTitle() ?? "").toBe("");
    expect(parsed.getAuthor() ?? "").toBe("");
    expect(parsed.getCreator() ?? "").toBe("");
    expect(parsed.getProducer() ?? "").toBe("");
    expect(parsed.getSubject() ?? "").toBe("");
    expect(parsed.getCreationDate()).toBeUndefined();
    expect(parsed.getModificationDate()).toBeUndefined();
  });

  it("applies Turkish numbering, Bates numbering, watermark, annotations, and true redaction flattening", async () => {
    const sample = await generateTurkishSamplePdf();
    const loaded = await loadPdfSource(sample, "full-test.pdf");
    const sources = new Map([[loaded.source.id, loaded.source]]);

    let rasterizerCalls = 0;
    const pagesWithEdits = loaded.pages.map((p, idx) =>
      idx === 1
        ? {
            ...p,
            redactions: [{ id: "r1", x: 0.3, y: 0.3, width: 0.25, height: 0.05 }],
            annotations: [
              {
                id: "a1",
                kind: "text" as const,
                x: 0.1,
                y: 0.1,
                width: 0.4,
                height: 0.05,
                text: "İncelendi — Öğrenci Şubesi",
                fontSize: 12,
                color: "#111111",
              },
              {
                id: "a2",
                kind: "signature" as const,
                x: 0.2,
                y: 0.7,
                width: 0.2,
                height: 0.08,
                color: "#000000",
                imageDataUrl: TINY_PNG_DATA_URL,
              },
            ],
          }
        : p
    );

    const outBytes = await buildWorkspacePdf(
      sources,
      pagesWithEdits,
      { ...BASE_NUMBERING, enabled: true, mode: "bates", prefix: "BZK" },
      { ...BASE_WATERMARK, enabled: true, text: "GİZLİ — ÖRNEKTİR" },
      CLEAN_METADATA,
      {
        trueRedactionDpi: 216,
        rasterizeRedactedPage: async () => {
          rasterizerCalls += 1;
          return TINY_PNG_BYTES;
        },
      }
    );

    expect(rasterizerCalls).toBe(1);
    const outDoc = await PDFDocument.load(outBytes);
    expect(outDoc.getPageCount()).toBe(4);
  });

  it("builds 2-Up and 4-Up A4 PDFs and an ISO ID-1 Card A4 PDF", async () => {
    const sample = await generateTurkishSamplePdf();

    const twoUp = await buildNUpPdf(sample, {
      pagesPerSheet: 2,
      orientation: "auto",
      marginMm: 10,
      gapMm: 6,
      drawBorders: true,
    });
    const twoUpDoc = await PDFDocument.load(twoUp);
    expect(twoUpDoc.getPageCount()).toBe(2);

    const fourUp = await buildNUpPdf(sample, {
      pagesPerSheet: 4,
      orientation: "auto",
      marginMm: 10,
      gapMm: 6,
      drawBorders: true,
    });
    const fourUpDoc = await PDFDocument.load(fourUp);
    expect(fourUpDoc.getPageCount()).toBe(1);

    const idCardPdf = await buildIdCardA4Pdf({
      frontDataUrl: TINY_PNG_DATA_URL,
      backDataUrl: TINY_PNG_DATA_URL,
      frontName: "on.png",
      backName: "arka.png",
      layout: "stacked",
      drawCutMarks: true,
      labelText: "Kimlik Fotokopisi",
      enhanceContrast: false,
    });
    const idDoc = await PDFDocument.load(idCardPdf);
    expect(idDoc.getPageCount()).toBe(1);
    const { width, height } = idDoc.getPage(0).getSize();
    expect(width).toBeCloseTo(A4_PORTRAIT_PT.width, 1);
    expect(height).toBeCloseTo(A4_PORTRAIT_PT.height, 1);
  });
});
