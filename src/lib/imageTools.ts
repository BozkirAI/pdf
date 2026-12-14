export interface ProcessedImage {
  dataUrl: string;
  width: number;
  height: number;
  name: string;
}

/**
 * Loads a PNG/JPG/WebP File or Blob in the browser, optionally applies whiteboard/notebook
 * contrast enhancement (white-point normalization + crisp ink darkening), and outputs
 * a PDF-ready PNG or JPEG data URL.
 */
export async function processImageFile(
  file: File,
  options: { enhanceContrast?: boolean; preserveAlpha?: boolean } = {}
): Promise<ProcessedImage> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`Görsel okunamadı: ${file.name}`));
      el.src = url;
    });

    const maxDim = 2400;
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Tuval bağlamı oluşturulamadı.");

    if (!options.preserveAlpha) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, w, h);
    }

    ctx.drawImage(img, 0, 0, w, h);

    if (options.enhanceContrast) {
      applyDocumentContrastBoost(ctx, w, h);
    }

    const usePng = Boolean(options.preserveAlpha);
    const dataUrl = usePng
      ? canvas.toDataURL("image/png")
      : canvas.toDataURL("image/jpeg", 0.9);

    return { dataUrl, width: w, height: h, name: file.name };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Enhances notebook / whiteboard photographs by stretching paper luminance toward clean white
 * and deepening dark pen ink while keeping colors natural.
 */
function applyDocumentContrastBoost(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number
) {
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  // Estimate 5th and 92nd percentile luminance on a strided sample
  const hist = new Uint32Array(256);
  let samples = 0;
  for (let i = 0; i < d.length; i += 16) {
    const lum = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
    hist[lum]++;
    samples++;
  }

  let low = 10;
  let high = 245;
  let acc = 0;
  for (let v = 0; v < 256; v++) {
    acc += hist[v];
    if (acc >= samples * 0.03) {
      low = v;
      break;
    }
  }
  acc = 0;
  for (let v = 255; v >= 0; v--) {
    acc += hist[v];
    if (acc >= samples * 0.08) {
      high = v;
      break;
    }
  }

  const range = Math.max(40, high - low);
  const factor = 255 / range;

  for (let i = 0; i < d.length; i += 4) {
    d[i] = clampByte((d[i] - low) * factor * 1.04);
    d[i + 1] = clampByte((d[i + 1] - low) * factor * 1.04);
    d[i + 2] = clampByte((d[i + 2] - low) * factor * 1.04);
  }

  ctx.putImageData(imgData, 0, 0);
}

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

/**
 * Triggers a clean local file download from a Uint8Array or string without touching any server.
 */
export function triggerLocalDownload(
  data: Uint8Array | string,
  filename: string,
  mimeType: string
) {
  const blobPart: BlobPart =
    typeof data === "string"
      ? data
      : new Uint8Array(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer);
  const blob = new Blob([blobPart], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
