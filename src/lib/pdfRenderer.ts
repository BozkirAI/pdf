import type { SourceDocument, WorkspacePage } from "../types/pdf";

type PdfJsModule = typeof import("pdfjs-dist");
type PdfDocProxy = import("pdfjs-dist").PDFDocumentProxy;

let pdfjsPromise: Promise<PdfJsModule> | null = null;
const docCache = new Map<string, Promise<PdfDocProxy>>();

async function getPdfJs(): Promise<PdfJsModule> {
  if (!pdfjsPromise) {
    pdfjsPromise = import("pdfjs-dist").then((mod) => {
      // Strictly same-origin local worker — zero external CDN requests
      mod.GlobalWorkerOptions.workerSrc = new URL(
        "./pdf.worker.min.mjs",
        window.location.href
      ).toString();
      return mod;
    });
  }
  return pdfjsPromise;
}

async function getPdfProxy(source: SourceDocument): Promise<PdfDocProxy> {
  const cached = docCache.get(source.id);
  if (cached) return cached;

  const promise = (async () => {
    const pdfjs = await getPdfJs();
    // Always pass a copy of bytes so PDF.js worker transfer never detaches our source buffer
    const copy = new Uint8Array(source.bytes);
    const task = pdfjs.getDocument({
      data: copy,
      useSystemFonts: true,
    });
    return task.promise;
  })();

  docCache.set(source.id, promise);
  return promise;
}

export function releaseSourceCache(sourceId: string) {
  const existing = docCache.get(sourceId);
  if (existing) {
    existing.then((doc) => doc.destroy()).catch(() => {});
    docCache.delete(sourceId);
  }
}

function drawBlankCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  style: "plain" | "lined" | "grid",
  scale: number
) {
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);

  if (style === "plain") return;

  ctx.strokeStyle = "#d8d8d8";
  ctx.lineWidth = Math.max(0.75, 0.6 * scale);
  const step = 24 * scale;
  const padX = 40 * scale;
  const padY = 48 * scale;

  ctx.beginPath();
  for (let y = padY; y < height - padY; y += step) {
    ctx.moveTo(padX, y);
    ctx.lineTo(width - padX, y);
  }
  if (style === "grid") {
    for (let x = padX; x <= width - padX; x += step) {
      ctx.moveTo(x, padY);
      ctx.lineTo(x, height - padY);
    }
  }
  ctx.stroke();
}

export async function renderWorkspacePageToCanvas(
  source: SourceDocument | undefined,
  page: WorkspacePage,
  canvas: HTMLCanvasElement,
  scale: number,
  dpr = Math.min(window.devicePixelRatio || 1, 2)
): Promise<{ width: number; height: number }> {
  const isRotated90 = page.rotation === 90 || page.rotation === 270;
  const cssW = Math.round((isRotated90 ? page.heightPt : page.widthPt) * scale);
  const cssH = Math.round((isRotated90 ? page.widthPt : page.heightPt) * scale);

  canvas.width = Math.max(1, Math.round(cssW * dpr));
  canvas.height = Math.max(1, Math.round(cssH * dpr));
  canvas.style.width = `${cssW}px`;
  canvas.style.height = `${cssH}px`;

  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) return { width: cssW, height: cssH };

  if (page.sourceId === null || !source) {
    drawBlankCanvas(
      ctx,
      canvas.width,
      canvas.height,
      page.blankStyle ?? "lined",
      scale * dpr
    );
    return { width: cssW, height: cssH };
  }

  const proxy = await getPdfProxy(source);
  const pdfPage = await proxy.getPage(page.sourcePageIndex + 1);
  const viewport = pdfPage.getViewport({
    scale: scale * dpr,
    rotation: page.rotation,
  });

  if (canvas.width !== Math.round(viewport.width) || canvas.height !== Math.round(viewport.height)) {
    canvas.width = Math.max(1, Math.round(viewport.width));
    canvas.height = Math.max(1, Math.round(viewport.height));
  }

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  await pdfPage.render({
    canvas,
    canvasContext: ctx,
    viewport,
  }).promise;

  return { width: cssW, height: cssH };
}

export async function renderThumbnailDataUrl(
  source: SourceDocument | undefined,
  page: WorkspacePage,
  targetWidth = 150
): Promise<string> {
  const isRotated90 = page.rotation === 90 || page.rotation === 270;
  const baseW = isRotated90 ? page.heightPt : page.widthPt;
  const scale = targetWidth / Math.max(1, baseW);

  const canvas = document.createElement("canvas");
  await renderWorkspacePageToCanvas(source, page, canvas, scale, 1.5);
  return canvas.toDataURL("image/jpeg", 0.82);
}

/**
 * TRUE PIXEL REDACTION RASTERIZER:
 * Renders the page at high DPI (e.g. 216 DPI = 3x 72pt), permanently burns solid #000000
 * rectangles over all redaction regions directly into the pixel buffer, and outputs PNG bytes.
 * Because the rebuilt PDF page contains ONLY this raster image, zero hidden text survives.
 */
export async function rasterizeRedactedPageToPng(
  source: SourceDocument | undefined,
  page: WorkspacePage,
  dpi = 216
): Promise<Uint8Array> {
  const scale = dpi / 72;
  const canvas = document.createElement("canvas");
  await renderWorkspacePageToCanvas(source, page, canvas, scale, 1);

  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#000000";
    for (const box of page.redactions) {
      const rx = Math.floor(box.x * canvas.width);
      const ry = Math.floor(box.y * canvas.height);
      const rw = Math.ceil(box.width * canvas.width);
      const rh = Math.ceil(box.height * canvas.height);
      ctx.fillRect(rx, ry, rw, rh);
    }
  }

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Sansürlü sayfa görüntüsü oluşturulamadı."))),
      "image/png"
    );
  });

  return new Uint8Array(await blob.arrayBuffer());
}

/**
 * Extracts plain text and Markdown from all workspace pages using pdf.js textContent.
 */
export async function extractWorkspaceText(
  sources: Map<string, SourceDocument>,
  pages: WorkspacePage[]
): Promise<{ plainText: string; markdown: string; pageTexts: string[] }> {
  const pageTexts: string[] = [];

  for (let i = 0; i < pages.length; i++) {
    const p = pages[i];
    if (p.sourceId === null) {
      pageTexts.push("(Boş not sayfası)");
      continue;
    }
    const src = sources.get(p.sourceId);
    if (!src) {
      pageTexts.push("");
      continue;
    }

    const proxy = await getPdfProxy(src);
    const pdfPage = await proxy.getPage(p.sourcePageIndex + 1);
    const content = await pdfPage.getTextContent();

    let lastY: number | null = null;
    const lines: string[] = [];
    let currentLine = "";

    for (const item of content.items) {
      if (!("str" in item)) continue;
      const str = item.str;
      const y = Array.isArray(item.transform) ? item.transform[5] : null;
      if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
        if (currentLine.trim()) lines.push(currentLine.trim());
        currentLine = str;
      } else {
        currentLine += (currentLine && str && !currentLine.endsWith(" ") ? " " : "") + str;
      }
      lastY = y;
    }
    if (currentLine.trim()) lines.push(currentLine.trim());
    pageTexts.push(lines.join("\n"));
  }

  const plainText = pageTexts
    .map((txt, idx) => `--- Sayfa ${idx + 1} ---\n${txt}`)
    .join("\n\n");

  const markdown = pageTexts
    .map((txt, idx) => `## Sayfa ${idx + 1}\n\n${txt}`)
    .join("\n\n---\n\n");

  return { plainText, markdown, pageTexts };
}

/**
 * Renders every workspace page at high DPI and packages them into a single ZIP archive
 * using lazy-loaded fflate.
 */
export async function exportPagesAsImageZip(
  sources: Map<string, SourceDocument>,
  pages: WorkspacePage[],
  format: "png" | "jpeg",
  dpi = 180,
  onProgress?: (done: number, total: number) => void
): Promise<Uint8Array> {
  const { zipSync } = await import("fflate");
  const files: Record<string, Uint8Array> = {};
  const scale = dpi / 72;
  const mime = format === "png" ? "image/png" : "image/jpeg";
  const ext = format === "png" ? "png" : "jpg";

  for (let i = 0; i < pages.length; i++) {
    const p = pages[i];
    const src = p.sourceId ? sources.get(p.sourceId) : undefined;
    const canvas = document.createElement("canvas");
    await renderWorkspacePageToCanvas(src, p, canvas, scale, 1);

    // Also burn redactions into exported image if any exist
    if (p.redactions.length > 0) {
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#000000";
        for (const box of p.redactions) {
          ctx.fillRect(
            Math.floor(box.x * canvas.width),
            Math.floor(box.y * canvas.height),
            Math.ceil(box.width * canvas.width),
            Math.ceil(box.height * canvas.height)
          );
        }
      }
    }

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("Sayfa görüntüsü oluşturulamadı."))),
        mime,
        format === "jpeg" ? 0.92 : undefined
      );
    });

    const name = `sayfa-${String(i + 1).padStart(3, "0")}.${ext}`;
    files[name] = new Uint8Array(await blob.arrayBuffer());
    onProgress?.(i + 1, pages.length);
  }

  return zipSync(files, { level: 0 });
}

/**
 * Bundles multiple split PDFs into a single ZIP download.
 */
export async function bundlePdfsAsZip(
  items: Array<{ name: string; bytes: Uint8Array }>
): Promise<Uint8Array> {
  const { zipSync } = await import("fflate");
  const map: Record<string, Uint8Array> = {};
  for (const item of items) {
    map[item.name] = item.bytes;
  }
  return zipSync(map, { level: 1 });
}
