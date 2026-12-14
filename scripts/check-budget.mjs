import { readFileSync, existsSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const distDir = resolve(rootDir, "dist");
const indexPath = resolve(distDir, "index.html");

const BUDGET_GZIP_BYTES = 55 * 1024; // 55 kB (56,320 bytes)

if (!existsSync(indexPath)) {
  console.error("dist/index.html not found. Run `npm run build` first.");
  process.exit(1);
}

const html = readFileSync(indexPath, "utf8");

// Extract all initially loaded JS files from <script type="module" src="..."> and <link rel="modulepreload" href="...">
const jsPaths = new Set();
const scriptRegex = /<script[^>]+type=["']module["'][^>]+src=["']([^"']+)["']/gi;
const preloadRegex = /<link[^>]+rel=["']modulepreload["'][^>]+href=["']([^"']+)["']/gi;

for (const rx of [scriptRegex, preloadRegex]) {
  let m;
  while ((m = rx.exec(html)) !== null) {
    const clean = m[1].replace(/^\.\//, "").replace(/^\//, "");
    if (clean.endsWith(".js") || clean.endsWith(".mjs")) {
      jsPaths.add(clean);
    }
  }
}

if (jsPaths.size === 0) {
  console.error("No initial JS entry chunks detected in dist/index.html.");
  process.exit(1);
}

let totalRaw = 0;
let totalGzip = 0;
let lazyViolation = false;

console.log("Initial shell JS chunks loaded on first paint:");
for (const rel of jsPaths) {
  const full = resolve(distDir, rel);
  const buf = readFileSync(full);
  const gz = gzipSync(buf, { level: 9 }).byteLength;
  totalRaw += buf.byteLength;
  totalGzip += gz;

  console.log(
    `  - ${rel}: ${(buf.byteLength / 1024).toFixed(2)} kB raw | ${(gz / 1024).toFixed(2)} kB gzip`
  );

  if (/pdf-lib|pdfjs|zip-vendor/i.test(rel)) {
    console.error(`  FAIL: Heavy vendor chunk "${rel}" was eagerly loaded in index.html!`);
    lazyViolation = true;
  }
}

console.log(
  `\nTotal initial shell JS: ${(totalRaw / 1024).toFixed(2)} kB raw | ${(totalGzip / 1024).toFixed(2)} kB gzip (budget: ${(BUDGET_GZIP_BYTES / 1024).toFixed(2)} kB gzip)`
);

if (lazyViolation) {
  console.error("Budget check FAILED: PDF vendor libraries must remain lazy-loaded.");
  process.exit(1);
}

if (totalGzip > BUDGET_GZIP_BYTES) {
  console.error(
    `Budget check FAILED: ${(totalGzip / 1024).toFixed(2)} kB gzip exceeds 55.00 kB gzip budget.`
  );
  process.exit(1);
}

console.log("Budget check PASSED! Initial JS shell is well under 55 kB gzip and PDF engines are strictly lazy.");
