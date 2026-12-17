import { A4_PORTRAIT_PT } from "./layoutMath";
import { loadTurkishFonts } from "./fontLoader";
import type { Locale } from "./i18n";

/**
 * Generates an instant 4-page sample PDF document (Study Notes + Agreement + Signature Form + Print Checklist)
 * directly in the browser in Turkish ("tr") or English ("en").
 */
export async function generateTurkishSamplePdf(
  locale: Locale = "tr"
): Promise<Uint8Array> {
  const isEn = locale === "en";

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

  doc.setTitle(
    isEn
      ? "KonPLR — BozkırEdu Sample Study Notes and Internship Agreement"
      : "KonPLR — BozkırEdu Örnek Ders Notu ve Staj Sözleşmesi"
  );
  doc.setAuthor("Deniz Çınar Güven — BozkırEdu");
  doc.setSubject(
    isEn
      ? "Sample 4-Page English PDF Practice Document"
      : "Örnek 4 Sayfalık Türkçe PDF Çalışma Belgesi"
  );
  doc.setCreator(
    isEn
      ? "KonPLR — BozkırEdu PDF Studio (Test Metadata)"
      : "KonPLR — BozkırEdu PDF Stüdyosu (Test Meta Verisi)"
  );
  doc.setProducer(isEn ? "KonPLR PDF Engine" : "KonPLR PDF Motoru");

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
    page.drawText(
      isEn
        ? "BozkırEdu | KonPLR  —  Sample Document"
        : "BozkırEdu | KonPLR  —  Örnek Belge",
      {
        x: 58,
        y: H - 64,
        size: 8.5,
        font: bold,
        color: ink,
      }
    );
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

  // --- PAGE 1: Study Notes ---
  const p1 = doc.addPage([W, H]);
  drawHeader(
    p1,
    isEn ? "SECTION 1  /  STUDY NOTES" : "BÖLÜM 1  /  DERS ÖZETİ",
    isEn
      ? "Network Security and Client-Side Privacy"
      : "Ağ Güvenliği ve İstemci Taraflı Gizlilik",
    isEn ? "Sample 1 / 4" : "Örnek 1 / 4"
  );

  const p1Paragraphs = isEn
    ? [
        "Processing user documents strictly inside device memory without uploading them to a remote server offers the strongest privacy guarantee for ID photocopies, exam papers, and official agreements.",
        "In a pure client-side architecture, file bytes never touch the network stack. Locking Content Security Policy (CSP) connect-src to 'self' technically eliminates third-party trackers and silent file exfiltration.",
      ]
    : [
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

  p1.drawText(
    isEn
      ? "1.1. Comparison Table: Cloud vs. Local PDF Processing"
      : "1.1. Karşılaştırma Tablosu: Bulut vs. Yerel PDF İşleme",
    {
      x: 48,
      y: y - 10,
      size: 13,
      font: bold,
      color: ink,
    }
  );
  y -= 36;

  const rows: Array<[string, string, string]> = isEn
    ? [
        ["Criteria", "Cloud PDF Sites", "KonPLR (BozkırEdu)"],
        ["Data Transfer", "Uploaded to servers", "0 Bytes (Browser only)"],
        ["File & Page Limits", "Usually paywalled", "Unlimited and free"],
        ["Offline Support", "Internet required", "Works offline via PWA"],
        ["Redaction Safety", "Often surface box only", "Permanent pixel burn"],
      ]
    : [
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
        size: 9.5,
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
  p1.drawText(
    isEn
      ? "Workshop Tip: Photocopy Saver (N-Up)"
      : "Atölye İpucu: Fotokopi Tasarrufu (N-Up)",
    {
      x: 62,
      y: 172,
      size: 11,
      font: bold,
      color: ink,
    }
  );
  p1.drawText(
    isEn
      ? "Open the Print & ID Card tab and choose 4-Up to fit all 4 pages of this sample document onto a single A4 sheet, saving 75% paper."
      : "Bu 4 sayfalık örnek belgeyi sağ üstteki Baskı & Kimlik sekmesinden 4-Up seçerek tek bir A4 yaprağına sığdırabilir ve %75 kâğıt tasarrufu sağlayabilirsin.",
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

  // --- PAGE 2: Sample Agreement & Sensitive Fields (True Redaction Test) ---
  const p2 = doc.addPage([W, H]);
  drawHeader(
    p2,
    isEn
      ? "SECTION 2  /  TRUE REDACTION TEST PAGE"
      : "BÖLÜM 2  /  GÜVENLİ SANSÜR DENEME SAYFASI",
    isEn
      ? "Sample Student Internship & Confidentiality Agreement"
      : "Örnek Öğrenci Staj ve Gizlilik Sözleşmesi",
    isEn ? "Sample 2 / 4" : "Örnek 2 / 4"
  );

  p2.drawText(
    isEn
      ? "Draw boxes over the synthetic personal data below using the True Redaction tool and click Burn Pixels to verify zero text leakage:"
      : "Aşağıdaki kutuda yer alan sentetik kişisel verilerin üzerini 'Güvenli Sansür' aracıyla çizip piksellere yakarak kalıcı karartmayı test edebilirsin:",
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

  const sensitiveFields: Array<[string, string]> = isEn
    ? [
        ["Full Name:", "Alex Morgan (Sample Student)"],
        ["National ID No:", "10000000146"],
        ["Phone Number:", "+90 555 000 00 00"],
        ["Email Address:", "sample.student@bozkiredu.org"],
        ["School / Student ID:", "Bozkır Tech High School — 2026-1042"],
        ["Agreement Code:", "BZK-STJ-2026-8841"],
      ]
    : [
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

  p2.drawText(
    isEn ? "Clause 1 — Confidentiality" : "Madde 1 — Gizlilik Taahhüdü",
    {
      x: 48,
      y: H - 455,
      size: 12.5,
      font: bold,
      color: ink,
    }
  );
  const clauses = isEn
    ? [
        "1.1. Both parties agree to use documents shared for educational workshops strictly for their intended academic purpose.",
        "1.2. Before sharing with third parties, ID numbers and phone lines are permanently removed from the text tree using True Pixel Redaction.",
        "1.3. Hidden author, software, and timestamp metadata are scrubbed prior to export.",
      ]
    : [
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

  // --- PAGE 3: Sign & Stamp Form ---
  const p3 = doc.addPage([W, H]);
  drawHeader(
    p3,
    isEn
      ? "SECTION 3  /  SIGN & ANNOTATE TEST PAGE"
      : "BÖLÜM 3  /  İMZALA & ÜZERİNE YAZ DENEME SAYFASI",
    isEn
      ? "Delivery, Approval & Handwritten Signature Form"
      : "Teslim, Onay ve El Yazısı İmza Tutanağı",
    isEn ? "Sample 3 / 4" : "Örnek 3 / 4"
  );

  p3.drawText(
    isEn
      ? "Use this page to try the Bezier handwritten signature pad, Unicode text boxes, date stamp, checkmarks, and transparent PNG stamps in the Sign & Write tab."
      : "Bu sayfa; 'İmzala & Yaz' sekmesindeki el yazısı Bézier imza, Türkçe metin kutusu, tarih damgası, onay işareti ve PNG kurumsal kaşe araçlarını denemen için hazırlanmıştır.",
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

  const formRows = isEn
    ? ["Submission Date:", "Receiving Instructor / Unit:", "Notes & Remarks:"]
    : [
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
  p3.drawText(
    isEn ? "STUDENT / PARTICIPANT SIGNATURE" : "ÖĞRENCİ / KATILIMCI İMZASI",
    {
      x: 62,
      y: boxY + 128,
      size: 9,
      font: bold,
      color: muted,
    }
  );
  p3.drawText(
    isEn ? "(Place handwritten signature here)" : "(Buraya el yazısı imza yerleştir)",
    {
      x: 62,
      y: boxY + 16,
      size: 8.5,
      font: regular,
      color: muted,
    }
  );

  p3.drawRectangle({
    x: 48 + boxW + 24,
    y: boxY,
    width: boxW,
    height: 150,
    borderColor: ink,
    borderWidth: 1,
  });
  p3.drawText(
    isEn ? "ADVISOR / OFFICIAL STAMP" : "DANIŞMAN / KURUM KAŞESİ",
    {
      x: 62 + boxW + 24,
      y: boxY + 128,
      size: 9,
      font: bold,
      color: muted,
    }
  );
  p3.drawText(
    isEn ? "(Place transparent PNG stamp here)" : "(Buraya şeffaf PNG kaşe ekle)",
    {
      x: 62 + boxW + 24,
      y: boxY + 16,
      size: 8.5,
      font: regular,
      color: muted,
    }
  );

  // --- PAGE 4: Print & Archival Checklist ---
  const p4 = doc.addPage([W, H]);
  drawHeader(
    p4,
    isEn
      ? "SECTION 4  /  CHECKLIST & PRINT TEST"
      : "BÖLÜM 4  /  KONTROL LİSTESİ & BASKI TESTİ",
    isEn
      ? "Pre-Submission Verification & Print Steps"
      : "Teslim Öncesi Kontrol ve Arşivleme Adımları",
    isEn ? "Sample 4 / 4" : "Örnek 4 / 4"
  );

  const checklist = isEn
    ? [
        "Are all pages in the right order and oriented properly?",
        "Have IDs and phone lines been burned permanently with True Pixel Redaction?",
        "Are page numbers (Page X / Y or Bates) applied to the header or footer?",
        "Is a diagonal translucent watermark (SAMPLE / CONFIDENTIAL) added if needed?",
        "Were hidden author, creator, and date metadata scrubbed before export?",
        "Is 2-Up or 4-Up photocopy saver layout configured for printing?",
      ]
    : [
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
    isEn
      ? "KonPLR · BozkırEdu PDF Studio — pdf.bozkiredu.org · Deniz Çınar Güven (MIT License)"
      : "KonPLR · BozkırEdu PDF Stüdyosu — pdf.bozkiredu.org · Deniz Çınar Güven (MIT Lisansı)",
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
