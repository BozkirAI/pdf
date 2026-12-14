import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const workerCandidates = [
  resolve(rootDir, "node_modules/pdfjs-dist/build/pdf.worker.min.mjs"),
  resolve(rootDir, "node_modules/pdfjs-dist/build/pdf.worker.mjs"),
];
const targetWorker = resolve(rootDir, "public/pdf.worker.min.mjs");

const src = workerCandidates.find((p) => existsSync(p));
if (!src) {
  console.error("pdfjs-dist worker not found in node_modules/pdfjs-dist/build/");
  process.exit(1);
}

mkdirSync(dirname(targetWorker), { recursive: true });
copyFileSync(src, targetWorker);
console.log(`Copied local PDF.js worker -> public/pdf.worker.min.mjs`);
