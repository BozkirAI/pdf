import { createServer } from "node:http";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { extname, join, resolve } from "node:path";
import { execFileSync } from "node:child_process";
import { chromium } from "playwright";

const ROOT = resolve(process.cwd());
const DIST = resolve(ROOT, "dist");
const FRAMES_DIR = resolve(ROOT, ".tmp-demo-frames");
const DEMO_GIF = resolve(ROOT, "docs/assets/demo.gif");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
};

const STRICT_CSP =
  "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; worker-src 'self' blob:; connect-src 'self'; media-src 'none'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";

function startDistServer(port = 4179) {
  return new Promise((resolveServer) => {
    const server = createServer((req, res) => {
      const rawUrl = (req.url || "/").split("?")[0];
      let relPath = rawUrl === "/" ? "index.html" : rawUrl.replace(/^\/+/, "");
      let filePath = join(DIST, relPath);
      if (!existsSync(filePath) || statSync(filePath).isDirectory()) {
        filePath = join(DIST, "index.html");
      }
      const ext = extname(filePath).toLowerCase();
      res.writeHead(200, {
        "Content-Type": MIME[ext] || "application/octet-stream",
        "Content-Security-Policy": STRICT_CSP,
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "DENY",
        "Referrer-Policy": "no-referrer",
      });
      res.end(readFileSync(filePath));
    });
    server.listen(port, "127.0.0.1", () => {
      resolveServer({ server, url: `http://127.0.0.1:${port}/` });
    });
  });
}

async function generateBrandPngs(browser) {
  const brandDir = resolve(ROOT, "public/brand");
  mkdirSync(brandDir, { recursive: true });

  // 1) Generate 192x192 and 512x512 PWA icons from favicon.svg
  const favSvg = readFileSync(resolve(brandDir, "favicon.svg"), "utf8");
  for (const size of [192, 512]) {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    await page.setContent(
      `<!doctype html><body style="margin:0;background:transparent;display:grid;place-items:center;width:${size}px;height:${size}px">${favSvg.replace('width="64" height="64"', `width="${size}" height="${size}"`)}</body>`
    );
    await page.screenshot({
      path: resolve(brandDir, `icon-${size}.png`),
      omitBackground: true,
    });
    await page.close();
  }

  // 2) Generate 1200x630 editorial OG cover PNG with real BozkırEdu | KonPLR lockup
  const lockupB64 = readFileSync(resolve(brandDir, "bozkiredu-konplr-light.png")).toString("base64");
  const ogPage = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await ogPage.setContent(`<!doctype html>
  <html lang="tr"><body style="margin:0;width:1200px;height:630px;background:#ffffff;background-image:radial-gradient(rgba(0,0,0,0.08) 1.2px, transparent 1.2px);background-size:24px 24px;font-family:system-ui,-apple-system,'Segoe UI',sans-serif;color:#000;display:flex;flex-direction:column;justify-content:space-between;padding:56px 64px;box-sizing:border-box;">
    <div style="display:flex;align-items:center;justify-content:space-between;">
      <div style="display:flex;align-items:center;gap:18px;">
        <img src="data:image/png;base64,${lockupB64}" style="height:56px;width:auto;display:block;" />
        <div style="padding:6px 14px;border:1.5px solid #dcdcdc;border-radius:8px;background:#f5f5f5;font-size:16px;font-weight:700;color:#4a4a4a;">PDF Stüdyosu</div>
      </div>
      <div style="padding:8px 16px;border:1.5px solid #000;border-radius:8px;font-size:15px;font-weight:700;background:#000;color:#fff;">%100 Yerel · 0 Bayt Ağ</div>
    </div>
    <div>
      <div style="font-size:56px;line-height:1.08;letter-spacing:-0.03em;max-width:980px;">
        <span style="font-weight:300">KonPLR ile dosyaların cihazında kalır. </span><span style="font-weight:800;font-style:italic">Tarayıcı içi</span> <span style="font-weight:300">PDF iş istasyonu.</span>
      </div>
      <p style="margin-top:20px;font-size:22px;color:#4a4a4a;max-width:920px;line-height:1.45;">
        Birleştir, böl, el yazısıyla imzala, piksellere yakarak kalıcı sansürle, 2-Up / 4-Up fotokopi tasarrufu ve gerçek boyutlu kimlik A4 çıktısı al.
      </p>
    </div>
    <div style="display:flex;align-items:center;justify-content:space-between;border-top:1.5px solid #dcdcdc;padding-top:20px;font-size:16px;color:#4a4a4a;">
      <div><strong>KonPLR · pdf.bozkiredu.org</strong> · Ücretsiz · Reklamsız · Çevrimdışı PWA</div>
      <div>Deniz Çınar Güven (BozkırAI / BozkırEdu) · MIT</div>
    </div>
  </body></html>`);
  await ogPage.screenshot({ path: resolve(brandDir, "og-cover.png") });
  await ogPage.close();
  console.log("Generated public/brand/icon-192.png, icon-512.png, og-cover.png");
}

async function main() {
  if (!existsSync(DIST)) {
    throw new Error("dist/ does not exist. Run `npm run build` first.");
  }

  rmSync(FRAMES_DIR, { recursive: true, force: true });
  mkdirSync(FRAMES_DIR, { recursive: true });
  mkdirSync(resolve(ROOT, "docs/assets"), { recursive: true });

  const { server, url } = await startDistServer(4179);
  let browser;
  try {
    browser = await chromium.launch({ headless: true });
  } catch {
    browser = await chromium.launch({ headless: true, channel: "chrome" });
  }

  const consoleErrors = [];
  const pageErrors = [];
  const externalRequests = [];
  let frameIndex = 0;

  const snap = async (page, repeat = 1) => {
    const tmp = join(FRAMES_DIR, `frame-${String(frameIndex).padStart(4, "0")}.png`);
    await page.screenshot({ path: tmp });
    frameIndex++;
    for (let i = 1; i < repeat; i++) {
      writeFileSync(
        join(FRAMES_DIR, `frame-${String(frameIndex).padStart(4, "0")}.png`),
        readFileSync(tmp)
      );
      frameIndex++;
    }
  };

  try {
    await generateBrandPngs(browser);

    const context = await browser.newContext({
      viewport: { width: 960, height: 540 },
      acceptDownloads: true,
      colorScheme: "light",
    });
    const page = await context.newPage();

    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => {
      pageErrors.push(String(err));
    });
    page.on("request", (req) => {
      const reqUrl = req.url();
      if (
        !reqUrl.startsWith("http://127.0.0.1:4179") &&
        !reqUrl.startsWith("data:") &&
        !reqUrl.startsWith("blob:")
      ) {
        externalRequests.push(reqUrl);
      }
    });

    // 1. Open Landing Hub
    await page.goto(url, { waitUntil: "networkidle" });
    await page.waitForTimeout(800); // let boot curtain settle

    // Verify JSON-LD structured data exists and parses cleanly
    const jsonLdCount = await page.evaluate(() => {
      const scripts = Array.from(
        document.querySelectorAll('script[type="application/ld+json"]')
      );
      scripts.forEach((s) => JSON.parse(s.textContent || "{}"));
      return scripts.length;
    });
    if (jsonLdCount < 1) throw new Error("Missing JSON-LD structured data");

    // Capture Landing Hub (Light)
    await snap(page, 6);

    // Verify TR -> EN language switch live on Landing Hub, then back to TR
    await page.getByRole("button", { name: /Dili İngilizce yap/i }).click();
    await page.waitForTimeout(200);
    const enHeroVisible = await page
      .getByRole("button", { name: /Open 4-Page Sample Document/i })
      .isVisible();
    if (!enHeroVisible) {
      throw new Error("English switch failed: English sample button not visible");
    }
    const htmlLangEn = await page.evaluate(() => document.documentElement.lang);
    if (htmlLangEn !== "en") {
      throw new Error(`Expected html[lang='en'], got '${htmlLangEn}'`);
    }
    console.log("VERIFIED Bilingual TR/EN switch on Landing Hub (html lang='en')");
    await page.getByRole("button", { name: /Switch language to Turkish/i }).click();
    await page.waitForTimeout(150);

    // Toggle Theme (Dark mode circular wave)
    await page.getByRole("button", { name: /Koyu temaya geç/i }).click();
    await page.waitForTimeout(550);
    await snap(page, 5);

    // Toggle back to Light mode
    await page.getByRole("button", { name: /Aydınlık temaya geç/i }).click();
    await page.waitForTimeout(550);
    await snap(page, 3);

    // 2. Click "4 Sayfalık Türkçe Örnek Belgeyi Aç"
    await page
      .getByRole("button", { name: /4 Sayfalık Türkçe Örnek Belgeyi Aç/i })
      .click();
    await page.waitForSelector('aside[aria-label="Sayfa küçük resimleri"]', {
      timeout: 15000,
    });
    await page.waitForTimeout(1000);
    await snap(page, 6);

    // Rotate active page 90° and snap
    await page.getByRole("button", { name: /Aktif sayfayı 90 derece döndür/i }).click();
    await page.waitForTimeout(550);
    await snap(page, 4);

    // Undo rotation (Ctrl+Z button)
    await page.getByRole("button", { name: /Geri al/i }).click();
    await page.waitForTimeout(350);

    // 3. Switch to "İmzala & Yaz" tab and go to Page 3
    await page.getByRole("tab", { name: /İmzala/i }).click();
    await page.waitForTimeout(350);
    await page.getByRole("button", { name: /Sonraki sayfa/i }).click();
    await page.waitForTimeout(250);
    await page.getByRole("button", { name: /Sonraki sayfa/i }).click();
    await page.waitForTimeout(500);

    // Open Bezier Signature Pad modal and draw signature
    await page.getByRole("button", { name: /El Yazısı Bézier İmza Çiz/i }).click();
    await page.waitForSelector('canvas[aria-label="El yazısı imza çizim alanı"]');
    const sigCanvas = page.locator('canvas[aria-label="El yazısı imza çizim alanı"]');
    const sbox = await sigCanvas.boundingBox();
    if (!sbox) throw new Error("Signature canvas missing");
    await page.mouse.move(sbox.x + 80, sbox.y + 115);
    await page.mouse.down();
    await page.mouse.move(sbox.x + 150, sbox.y + 55, { steps: 8 });
    await page.mouse.move(sbox.x + 210, sbox.y + 130, { steps: 8 });
    await page.mouse.move(sbox.x + 310, sbox.y + 70, { steps: 10 });
    await page.mouse.move(sbox.x + 410, sbox.y + 105, { steps: 8 });
    await page.mouse.up();
    await page.waitForTimeout(200);
    await snap(page, 5);

    await page.getByRole("button", { name: /Kaydet ve Sayfaya Ekle/i }).click();
    await page.waitForTimeout(450);
    await snap(page, 5);

    // 4. Switch to "Güvenli Sansür" (True Pixel Redaction) on Page 2
    await page.getByRole("tab", { name: /Sansür/i }).click();
    await page.waitForTimeout(300);
    await page.getByRole("button", { name: /Önceki sayfa/i }).click();
    await page.waitForTimeout(600);

    // Draw a redaction box over the sensitive TC Kimlik No & Phone area on Page 2
    const stageCanvas = page.locator('section[aria-label="Canlı PDF sayfa tuvali"] canvas');
    const cbox = await stageCanvas.boundingBox();
    if (!cbox) throw new Error("PDF stage canvas missing");

    // Drag across the sensitive info box (around y = 26%..44%, x = 32%..78%)
    await page.mouse.move(cbox.x + cbox.width * 0.34, cbox.y + cbox.height * 0.28);
    await page.mouse.down();
    await page.mouse.move(cbox.x + cbox.width * 0.72, cbox.y + cbox.height * 0.42, {
      steps: 10,
    });
    await page.mouse.up();
    await page.waitForTimeout(300);
    await snap(page, 5);

    // Click "Piksellere Yak ve Kalıcı Mühürle" -> capture laser scan + permanent rasterization!
    const burnBtn = page.getByRole("button", { name: /Piksellere Yak ve Kalıcı Mühürle/i });
    await burnBtn.click();
    await page.waitForTimeout(260);
    await snap(page, 3); // capture laser scan mid-sweep!
    await page.waitForTimeout(1400);
    await snap(page, 5); // permanently burned page!

    // Verify True Pixel Redaction: extract text on Page 2 -> TC Kimlik No "10000000146" MUST BE GONE!
    await page.getByRole("tab", { name: /Dönüştür/i }).click();
    await page.waitForTimeout(250);
    await page.getByRole("button", { name: /Belgedeki Metni Çıkar/i }).click();
    await page.waitForSelector('textarea[aria-label="Çıkarılan PDF metni"]', {
      timeout: 15000,
    });
    const extracted = await page
      .locator('textarea[aria-label="Çıkarılan PDF metni"]')
      .inputValue();
    if (extracted.includes("10000000146")) {
      throw new Error(
        "TRUE REDACTION FAILURE: Sensitive TC Kimlik No '10000000146' leaked in extracted text!"
      );
    }
    if (!extracted.includes("Ağ Güvenliği")) {
      throw new Error("Text extraction did not contain Page 1 Turkish content!");
    }
    console.log("VERIFIED True Pixel Redaction: TC Kimlik No '10000000146' permanently erased from PDF text tree!");

    // 5. Switch to "Filigran & Meta" tab and enable watermark + numbering
    await page.getByRole("tab", { name: /Filigran/i }).click();
    await page.waitForTimeout(300);
    await page.getByRole("button", { name: "ÖRNEKTİR", exact: true }).click();
    await page.waitForTimeout(350);
    await snap(page, 5);

    // 6. Switch to "Baskı & Kimlik" tab (4-Up animated A4 preview)
    await page.getByRole("tab", { name: /Baskı/i }).click();
    await page.waitForTimeout(450);
    await page.getByRole("button", { name: /4-Up/i }).click();
    await page.waitForTimeout(550);
    await snap(page, 6);

    // Switch to Kimlik Dizici sub-tab
    await page.getByRole("button", { name: /Kimlik Dizici/i }).click();
    await page.waitForTimeout(500);
    await snap(page, 5);

    // 7. Verify One-Click Download emits a real PDF file
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: /Tek Tıkla İndir/i }).click();
    const download = await downloadPromise;
    const dlPath = await download.path();
    if (!dlPath) throw new Error("Download path was null");
    const dlBytes = readFileSync(dlPath);
    if (!dlBytes.subarray(0, 5).toString("ascii").startsWith("%PDF-")) {
      throw new Error("Downloaded file is not a valid PDF");
    }
    console.log(`VERIFIED One-Click Download: ${download.suggestedFilename()} (${dlBytes.byteLength} bytes)`);
    await page.waitForTimeout(350);
    await snap(page, 5);

    await context.close();

    // 8. Responsive overflow & accessibility audit across 320px, 768px, 1440px
    for (const vp of [
      { width: 320, height: 640 },
      { width: 768, height: 1024 },
      { width: 1440, height: 900 },
    ]) {
      const rPage = await browser.newPage({ viewport: vp });
      rPage.on("console", (m) => {
        if (m.type() === "error") consoleErrors.push(`[${vp.width}px] ${m.text()}`);
      });
      rPage.on("pageerror", (e) => pageErrors.push(`[${vp.width}px] ${String(e)}`));
      await rPage.goto(url, { waitUntil: "networkidle" });
      await rPage.waitForTimeout(450);
      const overflow = await rPage.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth
      );
      if (overflow > 1) {
        throw new Error(`Horizontal overflow detected at ${vp.width}px: +${overflow}px`);
      }
      await rPage.close();
      console.log(`VERIFIED Responsive ${vp.width}x${vp.height}: 0px horizontal overflow`);
    }

    // 9. Compile 960x540 docs/assets/demo.gif via ffmpeg palettegen/paletteuse
    const palettePath = join(FRAMES_DIR, "palette.png");
    const inputPattern = join(FRAMES_DIR, "frame-%04d.png");
    execFileSync("ffmpeg", [
      "-y",
      "-framerate",
      "6",
      "-i",
      inputPattern,
      "-vf",
      "scale=960:540:flags=lanczos,palettegen=stats_mode=diff",
      palettePath,
    ]);
    execFileSync("ffmpeg", [
      "-y",
      "-framerate",
      "6",
      "-i",
      inputPattern,
      "-i",
      palettePath,
      "-lavfi",
      "scale=960:540:flags=lanczos[x];[x][1:v]paletteuse=dither=bayer:bayer_scale=3",
      DEMO_GIF,
    ]);
    const gifSize = statSync(DEMO_GIF).size;
    console.log(`Generated docs/assets/demo.gif (960x540, ${(gifSize / 1024).toFixed(1)} kB, ${frameIndex} frames)`);

    // 10. Strict Zero-Error & Zero-External-Request assertions
    if (externalRequests.length > 0) {
      throw new Error(`External network requests detected: ${externalRequests.join(", ")}`);
    }
    if (consoleErrors.length > 0) {
      throw new Error(`Console errors detected:\n${consoleErrors.join("\n")}`);
    }
    if (pageErrors.length > 0) {
      throw new Error(`Uncaught page errors detected:\n${pageErrors.join("\n")}`);
    }

    console.log("ALL PLAYWRIGHT VERIFICATIONS PASSED: 0 console errors, 0 page errors, 0 external network requests!");
  } finally {
    await browser.close();
    server.close();
    rmSync(FRAMES_DIR, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
