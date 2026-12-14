import { A4_PORTRAIT_PT } from "./layoutMath";
import { loadTurkishFonts } from "./fontLoader";

/**
 * Generates an instant 4-page Turkish sample PDF document (Ders Özeti + Sözleşme + İmza Formu + Kontrol Listesi)
 * directly in the browser so users can test every tool (Merge, Split, Sign, True Redaction, N-Up, Watermark, Text Extract)
 * without hunting for a file first.
 */
export async function generateTurkishSamplePdf(): Promise<Uint8Array> {
  const [{ PDFDocument, rgb }, fontkitMod, fonts] = await Promise.all([
    import("pdf-lib"),
    import("@pdf-lib/fontkit"),
    loadTurkishFonts(),
  ]);

  const fontkit = fontkitMod.default ?? fontkitMod;
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit as Parameters<typeof doc.registerFontkit>[0]);

  const regular = await doc.embedFont(fonts.regular, { subset: true });
  const bold = await doc.embedFont(fonts.bold, { subset: true });

  doc.setTitle("KonPLR — BozkırEdu Örnek Ders Notu ve Staj Sözleşmesi");
  doc.setAuthor("Deniz Çınar Güven — BozkırEdu");
  doc.setSubject("Örnek 4 Sayfalık Türkçe PDF Çalışma Belgesi");
  doc.setCreator("KonPLR — BozkırEdu PDF Stüdyosu (Test Meta Verisi)");
  doc.setProducer("KonPLR PDF Motoru");

  const W = A4_PORTRAIT_PT.width;
  const H = A4_PORTRAIT_PT.height;
  const ink = rgb(0.06, 0.06, 0.06);
  const muted = rgb(0.36, 0.36, 0.36);
  const line = rgb(0.82, 0.82, 0.82);
  const subtleBg = rgb(0.96, 0.96, 0.96);

  const drawHeader = (
    page: ReturnType<typeof doc.addPage>,
    sectionTag: string,
    pageTitle: string,
    pageNo: string
  ) => {
    page.drawRectangle({
      x: 48,
      y: H - 72,
      width: W - 96,
      height: 24,
      color: subtleBg,
      borderColor: line,
      borderWidth: 0.75,
    });
    page.drawText("BozkırEdu | KonPLR  —  Örnek Belge", {
      x: 58,
      y: H - 64,
      size: 8.5,
      font: bold,
      color: ink,
    });
    page.drawText(pageNo, {
      x: W - 116,
      y: H - 64,
      size: 8.5,
      font: regular,
      color: muted,
    });
    page.drawText(sectionTag, {
      x: 48,
      y: H - 106,
      size: 9.5,
      font: bold,
      color: muted,
    });
    page.drawText(pageTitle, {
      x: 48,
      y: H - 134,
      size: 20,
      font: bold,
      color: ink,
    });
    page.drawLine({
      start: { x: 48, y: H - 148 },
      end: { x: W - 48, y: H - 148 },
      thickness: 1.2,
      color: ink,
    });
  };

  // --- PAGE 1: Ders Özeti ---
  const p1 = doc.addPage([W, H]);
  drawHeader(
    p1,
    "BÖLÜM 1  /  DERS ÖZETİ",
    "Ağ Güvenliği ve İstemci Taraflı Gizlilik",
    "Örnek 1 / 4"
  );

  const p1Paragraphs = [
    "Modern web uygulamalarında kullanıcı belgelerinin sunucuya gönderilmeden doğrudan cihaz belleğinde işlenmesi, özellikle kimlik fotokopileri, öğrenci sınav kâğıtları ve resmi sözleşmeler için en yüksek gizlilik düzeyini sağlar.",
    "Tarayıcı içi mimaride (Client-Side Architecture) dosya baytları ağ katmanına çıkmaz. İçerik Güvenliği Politikası (CSP) üzerinden connect-src kuralı yalnızca kendi kaynağına ('self') kilitlendiğinde üçüncü taraf izleyici veya dosya yükleme riski teknik olarak sıfırlanır.",
  ];

  let y = H - 180;
  for (const para of p1Paragraphs) {
    const lines = wrapText(para, 76);
    for (const ln of lines) {
      p1.drawText(ln, { x: 48, y, size: 11, font: regular, color: ink });
      y -= 18;
    }
    y -= 10;
  }

  // Summary Table
  p1.drawText("1.1. Karşılaştırma Tablosu: Bulut vs. Yerel PDF İşleme", {
    x: 48,
    y: y - 10,
    size: 13,
    font: bold,
    color: ink,
  });
  y -= 36;

  const rows: Array<[string, string, string]> = [
    ["Ölçüt", "Bulut PDF Siteleri", "KonPLR (BozkırEdu)"],
    ["Veri Aktarımı", "Sunucuya yüklenir", "0 Bayt (Yalnızca tarayıcıda)"],
    ["Dosya & Sayfa Limiti", "Genellikle ücretli sınır", "Sınırsız ve tamamen ücretsiz"],
    ["Çevrimdışı Çalışma", "İnternet zorunlu", "PWA önbelleği ile internetsiz"],
    ["Sansür Güvenliği", "Çoğunlukla üst katman kutu", "Piksel yakmalı gerçek sansür"],
  ];

  const colX = [48, 200, 365];
  const colW = [152, 165, 182];
  rows.forEach((row, idx) => {
    const rowY = y - idx * 28;
    p1.drawRectangle({
      x: 48,
      y: rowY - 8,
      width: W - 96,
      height: 28,
      color: idx === 0 ? subtleBg : undefined,
      borderColor: line,
      borderWidth: 0.75,
    });
    row.forEach((cell, cIdx) => {
      p1.drawText(cell, {
        x: colX[cIdx] + 8,
        y: rowY + 2,
        size: idx === 0 ? 9.5 : 9.5,
        font: idx === 0 || cIdx === 2 ? bold : regular,
        color: ink,
        maxWidth: colW[cIdx] - 12,
      });
    });
  });

  p1.drawRectangle({
    x: 48,
    y: 120,
    width: W - 96,
    height: 76,
    color: subtleBg,
    borderColor: ink,
    borderWidth: 1,
  });
  p1.drawText("Atölye İpucu: Fotokopi Tasarrufu (N-Up)", {
    x: 62,
    y: 172,
    size: 11,
    font: bold,
    color: ink,
  });
  p1.drawText(
    "Bu 4 sayfalık örnek belgeyi sağ üstteki Baskı & Kimlik sekmesinden 4-Up seçerek tek bir A4 yaprağına sığdırabilir ve %75 kâğıt tasarrufu sağlayabilirsin.",
    {
      x: 62,
      y: 152,
      size: 10,
      font: regular,
      color: muted,
      maxWidth: W - 124,
      lineHeight: 15,
    }
  );

  // --- PAGE 2: Örnek Sözleşme ve Hassas Alanlar (True Redaction testi için) ---
  const p2 = doc.addPage([W, H]);
  drawHeader(
    p2,
    "BÖLÜM 2  /  GÜVENLİ SANSÜR DENEME SAYFASI",
    "Örnek Öğrenci Staj ve Gizlilik Sözleşmesi",
    "Örnek 2 / 4"
  );

  p2.drawText(
    "Aşağıdaki kutuda yer alan sentetik kişisel verilerin üzerini 'Güvenli Sansür' aracıyla çizip piksellere yakarak kalıcı karartmayı test edebilirsin:",
    {
      x: 48,
      y: H - 178,
      size: 10.5,
      font: regular,
      color: muted,
      maxWidth: W - 96,
      lineHeight: 16,
    }
  );

  p2.drawRectangle({
    x: 48,
    y: H - 410,
    width: W - 96,
    height: 196,
    color: subtleBg,
    borderColor: ink,
    borderWidth: 1,
  });

  const sensitiveFields: Array<[string, string]> = [
    ["Ad Soyad:", "Ahmet Yılmaz (Örnek Öğrenci)"],
    ["T.C. Kimlik No:", "10000000146"],
    ["Telefon Numarası:", "0555 000 00 00"],
    ["E-posta Adresi:", "ornek.ogrenci@bozkiredu.org"],
    ["Okul / Öğrenci No:", "Bozkır MTAL Bilişim Teknolojileri — 2026-1042"],
    ["Sözleşme Kodu:", "BZK-STJ-2026-8841"],
  ];

  let sy = H - 242;
  for (const [label, value] of sensitiveFields) {
    p2.drawText(label, { x: 66, y: sy, size: 11, font: bold, color: ink });
    p2.drawText(value, { x: 210, y: sy, size: 11, font: regular, color: ink });
    sy -= 28;
  }

  p2.drawText("Madde 1 — Gizlilik Taahhüdü", {
    x: 48,
    y: H - 455,
    size: 12.5,
    font: bold,
    color: ink,
  });
  const clauses = [
    "1.1. Taraflar, eğitim ve atölye çalışmaları kapsamında paylaşılan belgeleri yalnızca ilgili amaç doğrultusunda kullanmayı kabul eder.",
    "1.2. Üçüncü kişilerle paylaşılmadan önce T.C. Kimlik Numarası ve telefon gibi kişisel alanlar Gerçek Kalıcı Karartma (True Pixel Redaction) ile metin ağacından tamamen kazınır.",
    "1.3. Belge içindeki gizli yazar ve yazılım meta verileri dışa aktarma öncesinde temizlenir.",
  ];
  let cy = H - 482;
  for (const c of clauses) {
    for (const ln of wrapText(c, 78)) {
      p2.drawText(ln, { x: 48, y: cy, size: 10.5, font: regular, color: ink });
      cy -= 17;
    }
    cy -= 8;
  }

  // --- PAGE 3: İmza, Kaşe ve Onay Formu ---
  const p3 = doc.addPage([W, H]);
  drawHeader(
    p3,
    "BÖLÜM 3  /  İMZALA & ÜZERİNE YAZ DENEME SAYFASI",
    "Teslim, Onay ve El Yazısı İmza Tutanağı",
    "Örnek 3 / 4"
  );

  p3.drawText(
    "Bu sayfa; 'İmzala & Yaz' sekmesindeki el yazısı Bézier imza, Türkçe metin kutusu, tarih damgası, onay işareti ve PNG kurumsal kaşe araçlarını denemen için hazırlanmıştır.",
    {
      x: 48,
      y: H - 180,
      size: 10.5,
      font: regular,
      color: muted,
      maxWidth: W - 96,
      lineHeight: 16,
    }
  );

  // Form fields
  const formRows = [
    "Belge Teslim Tarihi:",
    "Teslim Alan Birim / Öğretmen:",
    "Açıklama / Notlar:",
  ];
  let fy = H - 245;
  for (const label of formRows) {
    p3.drawText(label, { x: 48, y: fy, size: 11, font: bold, color: ink });
    p3.drawLine({
      start: { x: 235, y: fy - 3 },
      end: { x: W - 48, y: fy - 3 },
      thickness: 0.8,
      color: line,
    });
    fy -= 42;
  }

  // Two signature boxes + 1 stamp box
  const boxY = 230;
  const boxW = (W - 96 - 24) / 2;
  p3.drawRectangle({
    x: 48,
    y: boxY,
    width: boxW,
    height: 150,
    borderColor: ink,
    borderWidth: 1,
  });
  p3.drawText("ÖĞRENCİ / KATILIMCI İMZASI", {
    x: 62,
    y: boxY + 128,
    size: 9,
    font: bold,
    color: muted,
  });
  p3.drawText("(Buraya el yazısı imza yerleştir)", {
    x: 62,
    y: boxY + 16,
    size: 8.5,
    font: regular,
    color: muted,
  });

  p3.drawRectangle({
    x: 48 + boxW + 24,
    y: boxY,
    width: boxW,
    height: 150,
    borderColor: ink,
    borderWidth: 1,
  });
  p3.drawText("DANIŞMAN / KURUM KAŞESİ", {
    x: 62 + boxW + 24,
    y: boxY + 128,
    size: 9,
    font: bold,
    color: muted,
  });
  p3.drawText("(Buraya şeffaf PNG kaşe ekle)", {
    x: 62 + boxW + 24,
    y: boxY + 16,
    size: 8.5,
    font: regular,
    color: muted,
  });

  // --- PAGE 4: Baskı ve Laboratuvar Kontrol Listesi ---
  const p4 = doc.addPage([W, H]);
  drawHeader(
    p4,
    "BÖLÜM 4  /  KONTROL LİSTESİ & BASKI TESTİ",
    "Teslim Öncesi Kontrol ve Arşivleme Adımları",
    "Örnek 4 / 4"
  );

  const checklist = [
    "Tüm sayfalar doğru sırada ve dikey/yatay hizalanmış mı?",
    "Hassas kimlik veya iletişim satırları piksel sansürüyle kalıcı karartıldı mı?",
    "Alt veya üst bilgiye sayfa numarası (Sayfa X / Y veya Bates) eklendi mi?",
    "Gerekliyse çapraz yarı saydam filigran (ÖRNEKTİR / GİZLİ) uygulandı mı?",
    "Yazar, yazılım ve tarih meta verileri tek tıkla sıfırlandı mı?",
    "Baskı için 2-Up veya 4-Up fotokopi tasarruf düzeni kontrol edildi mi?",
  ];

  let ly = H - 200;
  checklist.forEach((item, idx) => {
    p4.drawRectangle({
      x: 48,
      y: ly - 3,
      width: 15,
      height: 15,
      borderColor: ink,
      borderWidth: 1,
    });
    p4.drawText(`${idx + 1}. ${item}`, {
      x: 74,
      y: ly,
      size: 11,
      font: regular,
      color: ink,
      maxWidth: W - 122,
    });
    ly -= 40;
  });

  p4.drawLine({
    start: { x: 48, y: 120 },
    end: { x: W - 48, y: 120 },
    thickness: 0.75,
    color: line,
  });
  p4.drawText(
    "KonPLR · BozkırEdu PDF Stüdyosu — pdf.bozkiredu.org · Deniz Çınar Güven (MIT Lisansı)",
    {
      x: 48,
      y: 98,
      size: 9,
      font: regular,
      color: muted,
    }
  );

  return doc.save();
}

function wrapText(text: string, maxChars: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    if ((current + " " + word).trim().length <= maxChars) {
      current = (current + " " + word).trim();
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}
