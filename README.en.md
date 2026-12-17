<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./public/brand/bozkiredu-konplr-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="./public/brand/bozkiredu-konplr-light.png" />
    <img alt="BozkırEdu | KonPLR" src="./public/brand/bozkiredu-konplr-light.png" width="460" />
  </picture>
</p>

<p align="center">
  <a href="./README.md">Türkçe</a> · <strong>English</strong>
</p>

<h3 align="center">KonPLR · Free, ad-free, 100% browser-based offline PDF workstation</h3>

<p align="center">
  <strong>Live App:</strong> <a href="https://pdf.bozkiredu.org">https://pdf.bozkiredu.org</a> ·
  <strong>Repository:</strong> <a href="https://github.com/BozkirAI/pdf">BozkirAI/pdf</a> ·
  <strong>Developer:</strong> Deniz Çınar Güven (BozkırAI / BozkırEdu)
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Product-KonPLR-000000?style=flat-square" alt="Product: KonPLR" />
  <img src="https://img.shields.io/badge/Privacy-0_Bytes_Uploaded-000000?style=flat-square" alt="0 Bytes Uploaded" />
  <img src="https://img.shields.io/badge/CSP-connect--src_'self'-000000?style=flat-square" alt="CSP connect-src self" />
  <img src="https://img.shields.io/badge/Shell_JS-<55_kB_gzip-000000?style=flat-square" alt="Initial Shell under 55 kB gzip" />
  <img src="https://img.shields.io/badge/PWA-Offline_Ready-000000?style=flat-square" alt="Offline Ready PWA" />
  <img src="https://img.shields.io/badge/Languages-TR_%7C_EN-000000?style=flat-square" alt="Turkish and English" />
  <img src="https://img.shields.io/badge/License-MIT-000000?style=flat-square" alt="MIT License" />
</p>

<p align="center">
  <img src="./docs/assets/demo.gif" alt="KonPLR — BozkırEdu PDF Studio live preview" width="840" />
</p>

> **Goal:** Let students, teachers, and office teams merge, split, sign, permanently redact, and print-format exam sheets, study notes, contracts, and ID copies directly in the browser without uploading a single byte to any server.

**KonPLR** (`pdf.bozkiredu.org`) is an open-source offline PWA PDF workstation built for the BozkırEdu ecosystem by **Deniz Çınar Güven**. There are no accounts, file size limits, ads, or backend servers. Every PDF, photo, handwritten signature, and PNG corporate stamp stays in your own browser memory and local `IndexedDB`.

On initial load, only a compact shell is fetched. `pdf-lib` and `pdfjs-dist` (backed by a same-origin local worker) load dynamically only when you open a file or launch the built-in 4-page sample PDF. The `public/_headers` Cloudflare Pages policy enforces `connect-src 'self'` so outbound network requests are blocked by the browser itself.

## Tools and features

### Merge, organize, and split
Combine multiple PDFs and PNG, JPG, or WebP images on one desk. Reorder page thumbnails via drag-and-drop (with FLIP transitions) or keyboard buttons. Select odd, even, or custom ranges like `1-3, 5`, rotate pages by 90, 180, or 270 degrees, insert plain, lined, or grid blank A4 note pages, and split selected ranges into standalone PDFs or a ZIP archive.

### Sign and annotate
Add Unicode-safe (`Plus Jakarta Sans` embedded TTF) text boxes, date stamps, checkmarks, highlights, rectangles, and arrows directly on any page. The handwritten signature pad varies Bezier stroke width based on drawing velocity. Saved signatures and transparent PNG stamps remain stored locally in browser `IndexedDB`.

### True pixel redaction
Drawing a black rectangle over an ID number or phone line does not remove the underlying text, so anyone can still copy and paste it. In True Redaction mode, affected pages are rasterized at 180, 216, or 300 DPI, redaction regions are burned directly into pixels, and the original text tree is stripped completely.

### Page numbering, watermarks, and metadata scrubber
Add customizable header or footer page numbers (`Page 1 / 12` or Bates stamping like `BZK-0001`), place diagonal translucent watermarks (`SAMPLE`, `CONFIDENTIAL`, `DRAFT`, or custom text), and scrub hidden author, creator, producer, and timestamp metadata in one click.

### Photocopy saver (N-Up) and ISO ID card A4 arranger
The Print & ID Card tab ships with two specialized print tools:
- Photocopy Saver (N-Up) arranges 2 or 4 pages onto a single A4 sheet with margin, gap, orientation, and border controls.
- Official ID Card A4 Arranger aligns front and back photos of national IDs, student cards, or driver's licenses at exact ISO/IEC 7810 ID-1 physical dimensions (`85.6 × 53.98 mm`) stacked or side by side with crop marks.

### Image and text converters
Convert notebook or whiteboard photos into contrast-enhanced A4 PDFs, export PDF pages as a high-DPI PNG or JPG ZIP archive, and extract plain text to copy or download as `.txt` or `.md`.

### Bilingual interface, themes, and Low-RAM mode
Switch between Turkish (`TR`) and English (`EN`) at any time from the top bar, including built-in 4-page sample documents in both languages. Five high-contrast themes (White / Black, Black / White, Warm Paper, Midnight Ink, and Graphite Studio) transition via the View Transitions API. Both `prefers-reduced-motion` and a one-click No-Motion / Low-RAM toggle disable animations and blur effects on older or school hardware.

## Tech stack

Preact 10, TypeScript 5.8, Vite 6, Tailwind CSS v4, lazy-loaded `pdf-lib`, `@pdf-lib/fontkit`, `pdfjs-dist` with a local worker, `fflate`, self-hosted `@fontsource-variable/plus-jakarta-sans` and `@fontsource-variable/jetbrains-mono`, and native IndexedDB, View Transitions, and Service Worker APIs.

## Local setup and verification

```bash
# Install dependencies
npm install

# Start local dev server
npm run dev

# Type check
npm run typecheck

# Run Vitest unit tests
npm test

# Production build (copies local PDF.js worker + tsc + Vite)
npm run build

# Verify initial JS shell stays under 55 kB gzip
npm run check:budget

# Preview production build locally
npm run preview
```

## Privacy and license

KonPLR sends zero documents, signatures, analytics, or tracking cookies to external servers.

Licensed under the [MIT License](./LICENSE) (`Copyright (c) 2026 Deniz Çınar Güven (BozkırAI / BozkırEdu)`).
