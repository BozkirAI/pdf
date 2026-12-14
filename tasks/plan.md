# Implementation Plan: BozkırEdu PDF Stüdyosu (`pdf.bozkiredu.org`)

## Overview
BozkırEdu PDF Stüdyosu is a 100% browser-based, offline-capable PWA PDF workstation built for the BozkırEdu ecosystem (`pdf.bozkiredu.org`, MIT License, Deniz Çınar Güven / BozkırAI). It matches the BozkırEdu monochrome editorial design language from `mtal.bozkiredu.org`, loads `pdf-lib` and `pdfjs-dist` (with a local worker) strictly on demand so the initial JS shell remains under 55 kB gzipped, locks network egress via CSP `connect-src 'self'`, and provides unlimited local PDF merge, split, annotate/sign, true pixel redaction, watermark/numbering/metadata scrubbing, image/text conversion, N-Up photocopy saving, and ISO ID-1 card A4 arrangement.

## Architecture Decisions
1. **Preact 10 + TypeScript + Vite 6 + Tailwind CSS v4**: Guarantees a tiny initial JS shell (~15–25 kB gzipped, well under the 55 kB gzip limit) while keeping clean component modularity.
2. **Strict Lazy-Loading Boundary**: `pdf-lib`, `@pdf-lib/fontkit`, `pdfjs-dist`, `fflate`, and the Workbench bundle are dynamically imported only when the user opens a file, selects a tool with sample data, or starts an export.
3. **Self-Hosted Assets & Zero External Requests**: Plus Jakarta Sans and JetBrains Mono via `@fontsource-variable/*`, local `public/pdf.worker.min.mjs`, and local OFL Turkish-compatible TTF fonts in `public/fonts/` for `pdf-lib` Unicode (`ç, ğ, ı, İ, ö, ş, ü`) rendering.
4. **GPU-Composited 60 FPS Motion**: Uses CSS `linear()` spring easings, View Transitions API circular theme ripple, FLIP thumbnail reordering, velocity-sensitive Bezier canvas ink, redaction laser scan (`transform`/`opacity`/`clip-path` only), and honors both `prefers-reduced-motion` and a persisted Low-RAM / Animations Off toggle.
5. **Local Persistence**: Theme presets and Low-RAM settings live in `localStorage`; saved handwritten signatures and PNG corporate stamps live exclusively in browser `IndexedDB`.

## Task List

### Phase 1: Foundation & Core PDF Engine
- [ ] Task 1: Scaffold Vite + Preact + TypeScript + Tailwind v4 + Vitest + local fonts & worker
- [ ] Task 2: Build core PDF domain modules (`pdfEngine.ts`, `samplePdf.ts`, `layoutMath.ts`, `pdfRenderer.ts`, `imageTools.ts`, `signatureDb.ts`)

### Checkpoint: Foundation
- [ ] `npm run typecheck` passes
- [ ] Core PDF operations verified with Vitest unit tests

### Phase 2: Editorial UI, Motion System & Workbench
- [ ] Task 3: Implement BozkırEdu editorial CSS tokens, boot curtain, theme presets with View Transitions API ripple, and Landing Tool Hub
- [ ] Task 4: Implement PDF Workbench shell (Top toolbar with sliding pill tabs & undo/redo, FLIP drag-reorder thumbnail rail, zoomable live canvas with spring 90° rotation)
- [ ] Task 5: Implement Organize/Split, Annotate & Bezier Signature/Stamp, True Pixel Redaction with laser scan, Watermark/Numbering/Metadata Scrubber, N-Up & ID Card A4 Arranger, and Image/Text Converters

### Checkpoint: Full Feature Verification
- [ ] `npm run typecheck`, `npm test`, `npm run build` pass cleanly

### Phase 3: SEO, PWA, Security, Budget & Visual Proof
- [ ] Task 6: Add `index.html` SEO/JSON-LD/noscript, `robots.txt`, `sitemap.xml`, `manifest.webmanifest`, `sw.js`, Cloudflare `_headers`, SVG/PNG brand assets, `LICENSE`, and humanized `README.md`
- [ ] Task 7: Add `scripts/check-budget.mjs` (`npm run check:budget`) verifying `< 55 kB` gzip initial shell & lazy separation
- [ ] Task 8: Run Playwright E2E zero-console-error & zero-external-network verification across desktop and mobile viewports and capture 960×540 `docs/assets/demo.gif`

## Risks and Mitigations
| Risk | Impact | Mitigation |
|------|--------|------------|
| Initial JS shell exceeding 55 kB gzip | High | Use Preact + lazy-loaded Workbench + lazy `pdf-lib`/`pdfjs-dist`/`fflate`; enforce with `check:budget` |
| Turkish glyph corruption in `pdf-lib` WinAnsi fonts | High | Bundle OFL TTF font locally in `public/fonts/` and embed via `@pdf-lib/fontkit` |
| True Redaction leaking underlying text | High | Rasterize affected pages at 216 DPI with burned black boxes, rebuild page purely from flattened JPEG/PNG without original text stream |
| `pdfjs-dist` worker blocked by CSP or offline | High | Copy `pdf.worker.min.mjs` into `public/` and point `workerSrc` to same-origin `./pdf.worker.min.mjs` |
