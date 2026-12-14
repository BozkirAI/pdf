export type ThemePresetId = "bw-light" | "bw-dark" | "paper" | "midnight" | "slate";
export type ResolvedTheme = "light" | "dark";

export type WorkbenchTool =
  | "organize"
  | "annotate"
  | "redact"
  | "polish"
  | "print"
  | "convert";

export type RotationDegrees = 0 | 90 | 180 | 270;

export interface SourceDocument {
  id: string;
  name: string;
  size: number;
  bytes: Uint8Array;
  pageCount: number;
}

export type AnnotationKind =
  | "text"
  | "date"
  | "check"
  | "highlight"
  | "rect"
  | "arrow"
  | "signature"
  | "stamp";

export interface PageAnnotation {
  id: string;
  kind: AnnotationKind;
  /** Normalized coordinates (0..1) relative to unrotated displayed page box */
  x: number;
  y: number;
  width: number;
  height: number;
  text?: string;
  fontSize?: number;
  color: string;
  opacity?: number;
  strokeWidth?: number;
  /** For signature or stamp: PNG data URL */
  imageDataUrl?: string;
  /** For arrow: normalized end point */
  x2?: number;
  y2?: number;
}

export interface RedactionBox {
  id: string;
  /** Normalized 0..1 */
  x: number;
  y: number;
  width: number;
  height: number;
  label?: string;
  /** Whether pixel burn has been preview-sealed on this box */
  sealed?: boolean;
}

export interface WorkspacePage {
  id: string;
  sourceId: string | null; // null = inserted blank note page
  sourcePageIndex: number; // 0-based index in source PDF, -1 for blank
  sourceName: string;
  widthPt: number;
  heightPt: number;
  rotation: RotationDegrees;
  selected: boolean;
  blankStyle?: "plain" | "lined" | "grid";
  annotations: PageAnnotation[];
  redactions: RedactionBox[];
  /** If true, page has already been pixel-flattened into a burned PNG/JPEG source */
  trueRedacted?: boolean;
}

export type NumberingPosition =
  | "bottom-center"
  | "bottom-right"
  | "bottom-left"
  | "top-right"
  | "top-center";

export interface PageNumberingConfig {
  enabled: boolean;
  mode: "page-of-total" | "simple" | "bates";
  position: NumberingPosition;
  prefix: string;
  startNumber: number;
  batesDigits: number;
  fontSize: number;
  marginPt: number;
}

export interface WatermarkConfig {
  enabled: boolean;
  text: string;
  opacity: number; // 0.05..0.55
  fontSize: number; // 24..96
  angle: number; // -60..60
  color: string;
}

export interface MetadataConfig {
  scrubAll: boolean;
  title: string;
  author: string;
  subject: string;
}

export interface NUpConfig {
  pagesPerSheet: 2 | 4;
  orientation: "auto" | "portrait" | "landscape";
  marginMm: number;
  gapMm: number;
  drawBorders: boolean;
}

export interface IdCardConfig {
  frontDataUrl: string | null;
  backDataUrl: string | null;
  frontName: string;
  backName: string;
  layout: "stacked" | "side-by-side";
  drawCutMarks: boolean;
  labelText: string;
  enhanceContrast: boolean;
}

export interface SavedSignatureItem {
  id: string;
  kind: "signature" | "stamp";
  name: string;
  dataUrl: string;
  createdAt: number;
}

export interface WorkbenchSnapshot {
  pages: WorkspacePage[];
  numbering: PageNumberingConfig;
  watermark: WatermarkConfig;
  metadata: MetadataConfig;
}

export interface ExportOptions {
  trueRedactionDpi: number;
  rasterizeRedactedPage?: (
    page: WorkspacePage,
    dpi: number
  ) => Promise<Uint8Array>;
}
