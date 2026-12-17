import { useCallback, useEffect, useState } from "preact/hooks";
import type { ThemePresetId, WorkbenchTool } from "../types/pdf";

export type Locale = "tr" | "en";

const LANG_KEY = "bozkiredu-pdf-lang";

export function getInitialLocale(): Locale {
  if (typeof window === "undefined") return "tr";
  try {
    const params = new URLSearchParams(window.location.search);
    const q = params.get("lang");
    if (q === "en" || q === "tr") return q;
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === "en" || saved === "tr") return saved;
  } catch {
    // ignore storage errors
  }
  return "tr";
}

export function useLocale() {
  const [locale, setLocaleState] = useState<Locale>(getInitialLocale);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.lang = locale;
    document.title = LANDING_STRINGS[locale].pageTitle;
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      localStorage.setItem(LANG_KEY, next);
    } catch {
      // ignore
    }
  }, []);

  const toggleLocale = useCallback(() => {
    setLocale(locale === "tr" ? "en" : "tr");
  }, [locale, setLocale]);

  return { locale, setLocale, toggleLocale };
}

export interface ToolCardCopy {
  id: WorkbenchTool;
  title: string;
  subtitle: string;
  badge: string;
  highlights: string[];
  directNoFile?: boolean;
}

export interface LandingStrings {
  pageTitle: string;
  studioBadge: string;
  skipToContent: string;
  privacyPill: string;
  privacyTitle: string;
  offline: string;
  lowRamOn: string;
  lowRamOff: string;
  lowRamTitle: string;
  paletteLabel: string;
  paletteAria: string;
  themeNames: Record<ThemePresetId, string>;
  themeToLight: string;
  themeToDark: string;
  themeToggleTitle: string;
  langToggleAria: string;
  fileInputAria: string;
  heroEyebrow: string;
  heroLead: string;
  heroEmphasis: string;
  heroTail: string;
  heroBodyBefore: string;
  heroBodyStrong: string;
  heroBodyAfter: string;
  btnPickFiles: string;
  btnSampleLoading: string;
  btnSample: string;
  metaWorker: string;
  metaLicense: string;
  dropzoneRegionAria: string;
  dropzoneDraggingTitle: string;
  dropzoneIdleTitle: string;
  dropzoneSubtitle: string;
  btnBrowse: string;
  btnOpenIdCard: string;
  statZeroVal: string;
  statZeroLabel: string;
  statLazyVal: string;
  statLazyLabel: string;
  statIdbLabel: string;
  toolsHeading: string;
  toolsSubtitle: string;
  toolsBadge: string;
  btnOpenTool: string;
  btnStartWithFile: string;
  btnSampleShort: string;
  toolCards: ToolCardCopy[];
  privacySectionAria: string;
  pillar1Title: string;
  pillar1Before: string;
  pillar1After: string;
  pillar2Title: string;
  pillar2Body: string;
  pillar3Title: string;
  pillar3Body: string;
  footerBrand: string;
  footerMeta: string;
  errUnsupportedFile: string;
  errOpenFilePrefix: string;
  errUnexpected: string;
  errSamplePrefix: string;
  errSampleUnexpected: string;
  docNamePrint: string;
  docNameNew: string;
  sampleFileName: string;
}

export const LANDING_STRINGS: Record<Locale, LandingStrings> = {
  tr: {
    pageTitle:
      "KonPLR — BozkırEdu Ücretsiz, Çevrimdışı ve %100 Tarayıcı İçi PDF İş İstasyonu",
    studioBadge: "PDF Stüdyosu",
    skipToContent: "İçeriğe atla",
    privacyPill: "%100 Yerel · 0 B Ağ",
    privacyTitle:
      "Dosyalar sunucuya yüklenmez; CSP connect-src yalnızca yerel kaynaklara izin verir.",
    offline: "Çevrimdışı",
    lowRamOn: "Düşük RAM: Açık",
    lowRamOff: "Animasyonsuz Mod",
    lowRamTitle:
      "Animasyonları ve cam efektlerini kapatarak okul veya düşük RAM cihazlarda hafif modda çalış",
    paletteLabel: "Palet",
    paletteAria: "Tema paleti seç",
    themeNames: {
      "bw-light": "Beyaz / Siyah",
      "bw-dark": "Siyah / Beyaz",
      paper: "Sıcak Kâğıt",
      midnight: "Gece Mürekkebi",
      slate: "Grafit Stüdyo",
    },
    themeToLight: "Aydınlık temaya geç",
    themeToDark: "Koyu temaya geç",
    themeToggleTitle: "Tema değiştir (dairesel geçiş)",
    langToggleAria: "Dili İngilizce yap",
    fileInputAria: "PDF veya görsel dosyası seç",
    heroEyebrow: "Ücretsiz · Reklamsız · Dosya limiti yok · Çevrimdışı PWA",
    heroLead: "KonPLR ile dosyaların cihazında kalır. ",
    heroEmphasis: "Tarayıcı içi",
    heroTail: "PDF stüdyosu.",
    heroBodyBefore:
      "Birleştir, böl, el yazısıyla imzala, piksellere yakarak kalıcı sansürle ve fotokopi tasarruflu A4 çıktılar hazırla. ",
    heroBodyStrong: "Sunucuya tek bayt bile yüklenmez;",
    heroBodyAfter:
      " kimlik fotokopisi, sınav kâğıdı ve resmi sözleşmeler yalnızca kendi tarayıcının belleğinde işlenir.",
    btnPickFiles: "PDF veya Görsel Seç",
    btnSampleLoading: "Örnek belge hazırlanıyor...",
    btnSample: "4 Sayfalık Türkçe Örnek Belgeyi Aç",
    metaWorker: "Yerel PDF.js Worker",
    metaLicense: "MIT Açık Kaynak",
    dropzoneRegionAria: "Dosya bırakma alanı",
    dropzoneDraggingTitle: "Bırak ve yerel stüdyoyu aç",
    dropzoneIdleTitle: "PDF veya fotoğrafları buraya sürükle",
    dropzoneSubtitle:
      "Birden fazla PDF, PNG, JPG veya WebP dosyasını aynı anda bırakabilirsin. Dosya boyutu ya da sayfa sayısı sınırı yoktur.",
    btnBrowse: "Dosya Gözat",
    btnOpenIdCard: "Kimlik A4 Diziciyi Aç",
    statZeroVal: "0 Bayt",
    statZeroLabel: "Sunucu yüklemesi",
    statLazyVal: "Lazy Motor",
    statLazyLabel: "Açılışta yüklenmez",
    statIdbLabel: "Yerel imza şablonu",
    toolsHeading: "Araç Merkezi",
    toolsSubtitle:
      "İstediğin aracı seç; dosya seçerek ya da hazır 4 sayfalık Türkçe örnek belgeyle hemen başla.",
    toolsBadge: "6 modül · tek çalışma masası",
    btnOpenTool: "Aracı Aç",
    btnStartWithFile: "Dosya ile Başla",
    btnSampleShort: "Örnek PDF",
    toolCards: [
      {
        id: "organize",
        title: "Birleştir ve Sayfa Yönet",
        subtitle:
          "Birden fazla PDF ve görseli tek masada topla; sürükleyip sırala, 90°/180°/270° döndür, aralık seçip böl veya boş not sayfası ekle.",
        badge: "Sınırsız Sayfa",
        highlights: ["Çoklu PDF + Görsel", "Sürükle-Sırala (FLIP)", "Aralıkla Bölme (Split)"],
      },
      {
        id: "annotate",
        title: "İmzala ve Üzerine Yaz",
        subtitle:
          "Türkçe karakter uyumlu metin kutusu, tarih damgası, onay işareti, fosforlu vurgu, ok/kutu çizimi, el yazısı Bézier imza ve PNG kaşe ekle.",
        badge: "Yerel İmza Kasası",
        highlights: ["Hız Duyarlı El Yazısı", "Şeffaf PNG Kaşe", "IndexedDB Şablonlar"],
      },
      {
        id: "redact",
        title: "Güvenli Sansür (True Redaction)",
        subtitle:
          "T.C. kimlik no veya telefon gibi satırları piksellere yakarak kalıcı karart. Metin ağacından tamamen kazınır; kopyala-yapıştır sızıntısı olmaz.",
        badge: "İmza Özellik",
        highlights: ["Piksel Yakma (216-300 DPI)", "Sıfır Metin Sızıntısı", "Mühürleme Doğrulaması"],
      },
      {
        id: "polish",
        title: "Numara, Filigran ve Meta Veri",
        subtitle:
          "Sayfa veya Bates numarası bas, çapraz yarı saydam filigran ekle ve gizli yazar/yazılım/tarih meta verilerini tek tıkla sıfırla.",
        badge: "Resmi Evrak",
        highlights: ["Sayfa 1 / N & Bates", "Çapraz Filigran", "Meta Veri Temizleyici"],
      },
      {
        id: "print",
        title: "Baskı Tasarruf ve Kimlik Dizici",
        subtitle:
          "2 veya 4 sayfayı tek A4 yaprağına fotokopi tasarruflu diz ya da kimlik, öğrenci kartı ve ehliyetin ön-arkasını gerçek boyutta A4'e yerleştir.",
        badge: "İmza Özellik",
        highlights: ["2-Up / 4-Up A4 Izgara", "ISO 85,6×53,98 mm Kart", "Kesim İşaretli Çıktı"],
        directNoFile: true,
      },
      {
        id: "convert",
        title: "Görsel ve Metin Dönüştür",
        subtitle:
          "Defter veya tahta fotoğraflarını kontrast iyileştirmeli A4 PDF yap, sayfaları yüksek DPI PNG/JPG ZIP al ya da düz metni .txt / .md çıkar.",
        badge: "Çoklu Biçim",
        highlights: ["Tahta/Defter → A4 PDF", "Yüksek DPI ZIP", ".txt / .md Metin Çıkar"],
        directNoFile: true,
      },
    ],
    privacySectionAria: "Gizlilik ve teknik garanti",
    pillar1Title: "Sıfır Sunucu ve Sıkı CSP",
    pillar1Before:
      "Tarayıcı geliştirici araçlarının Ağ (Network) sekmesini açtığında yalnızca kendi sayfanı görürsün. ",
    pillar1After:
      " kuralı herhangi bir harici sunucuya veri çıkışını teknik olarak engeller.",
    pillar2Title: "Gerçek Kalıcı Sansür",
    pillar2Body:
      "Siyah kutu çizmek metni gizlemez; alttaki yazı kopyalanabilir. Güvenli Sansür modumuz ilgili sayfayı yüksek DPI görsele dönüştürüp pikselleri kalıcı yakar ve metin katmanını tamamen siler.",
    pillar3Title: "Okul Bilgisayarları ve Çevrimdışı PWA",
    pillar3Body:
      "PDF motoru yalnızca dosya açıldığında dinamik olarak yüklenir. Service Worker önbelleği sayesinde internetsiz ortamda veya MEB filtreli okul ağında sorunsuz çalışır.",
    footerBrand: "KonPLR · BozkırEdu PDF Stüdyosu",
    footerMeta:
      "(pdf.bozkiredu.org) · Geliştirici: Deniz Çınar Güven (BozkırAI / BozkırEdu) · MIT Lisansı",
    errUnsupportedFile:
      "Desteklenen bir PDF veya görsel (PNG, JPG, WebP) seçmelisin.",
    errOpenFilePrefix: "Dosya açılamadı:",
    errUnexpected: "Dosya işlenirken beklenmeyen bir hata oluştu.",
    errSamplePrefix: "Örnek belge oluşturulamadı:",
    errSampleUnexpected: "Örnek belge hazırlanırken hata oluştu.",
    docNamePrint: "Kimlik Kartı & Baskı A4",
    docNameNew: "Yeni Çalışma",
    sampleFileName: "KonPLR-Ornek-Ders-ve-Sozlesme.pdf",
  },
  en: {
    pageTitle:
      "KonPLR — BozkırEdu Free, Offline, 100% Browser-Based PDF Workstation",
    studioBadge: "PDF Studio",
    skipToContent: "Skip to content",
    privacyPill: "100% Local · 0 B Network",
    privacyTitle:
      "Files never leave your device; CSP connect-src permits local same-origin access only.",
    offline: "Offline",
    lowRamOn: "Low RAM: On",
    lowRamOff: "No-Motion Mode",
    lowRamTitle:
      "Disable animations and blur effects for low-RAM or school computers",
    paletteLabel: "Palette",
    paletteAria: "Choose color palette",
    themeNames: {
      "bw-light": "White / Black",
      "bw-dark": "Black / White",
      paper: "Warm Paper",
      midnight: "Midnight Ink",
      slate: "Graphite Studio",
    },
    themeToLight: "Switch to light theme",
    themeToDark: "Switch to dark theme",
    themeToggleTitle: "Switch theme (circular ripple)",
    langToggleAria: "Switch language to Turkish",
    fileInputAria: "Select PDF or image files",
    heroEyebrow: "Free · Ad-free · No file limits · Offline PWA",
    heroLead: "With KonPLR your files stay on device. ",
    heroEmphasis: "Browser-native",
    heroTail: "PDF studio.",
    heroBodyBefore:
      "Merge, split, sign by hand, permanently redact pixels, and arrange photocopy-saving A4 layouts. ",
    heroBodyStrong: "Not a single byte goes to a server;",
    heroBodyAfter:
      " ID copies, exam sheets, and official agreements stay strictly inside your browser memory.",
    btnPickFiles: "Select PDF or Images",
    btnSampleLoading: "Preparing sample PDF...",
    btnSample: "Open 4-Page Sample Document",
    metaWorker: "Local PDF.js Worker",
    metaLicense: "MIT Open Source",
    dropzoneRegionAria: "File drop area",
    dropzoneDraggingTitle: "Drop files to open local studio",
    dropzoneIdleTitle: "Drop PDFs or photos here",
    dropzoneSubtitle:
      "Drop multiple PDF, PNG, JPG, or WebP files at once. There are no file size or page count limits.",
    btnBrowse: "Browse Files",
    btnOpenIdCard: "Open ID Card A4 Arranger",
    statZeroVal: "0 Bytes",
    statZeroLabel: "Server upload",
    statLazyVal: "Lazy Engine",
    statLazyLabel: "Loaded on demand",
    statIdbLabel: "Local signature vault",
    toolsHeading: "Tool Hub",
    toolsSubtitle:
      "Pick a tool below to start with your own files or try the built-in 4-page sample document.",
    toolsBadge: "6 modules · one workbench",
    btnOpenTool: "Open Tool",
    btnStartWithFile: "Start with File",
    btnSampleShort: "Sample PDF",
    toolCards: [
      {
        id: "organize",
        title: "Merge & Organize Pages",
        subtitle:
          "Combine multiple PDFs and images on one desk; drag to reorder, rotate 90°/180°/270°, delete ranges, insert blank note pages, or split.",
        badge: "Unlimited Pages",
        highlights: ["Multi-PDF + Images", "Drag-Reorder (FLIP)", "Range Split / Extract"],
      },
      {
        id: "annotate",
        title: "Sign & Annotate",
        subtitle:
          "Place Unicode text boxes, date stamps, checkmarks, highlights, arrows, rectangles, velocity-sensitive Bezier signatures, and PNG stamps.",
        badge: "Local Vault",
        highlights: ["Velocity Ink Signature", "Transparent PNG Stamp", "IndexedDB Templates"],
      },
      {
        id: "redact",
        title: "True Pixel Redaction",
        subtitle:
          "Permanently burn black pixels over IDs, phone numbers, or sensitive lines. Strips the underlying text tree completely with zero copy-paste leaks.",
        badge: "Signature Feature",
        highlights: ["Pixel Burn (216-300 DPI)", "Zero Text Leakage", "Sealed Verification"],
      },
      {
        id: "polish",
        title: "Numbering, Watermark & Metadata",
        subtitle:
          "Stamp page numbers or Bates codes in headers/footers, add diagonal translucent watermarks, and scrub hidden author/software metadata in one click.",
        badge: "Official Docs",
        highlights: ["Page 1 / N & Bates", "Diagonal Watermark", "Metadata Scrubber"],
      },
      {
        id: "print",
        title: "Print Saver & ID Card Arranger",
        subtitle:
          "Lay out 2 or 4 pages onto one A4 sheet for photocopy savings, or align front & back ID/student/license photos at exact ISO 85.6 × 53.98 mm on A4.",
        badge: "Signature Feature",
        highlights: ["2-Up / 4-Up A4 Grid", "ISO 85.6×53.98 mm Card", "Crop Marks Included"],
        directNoFile: true,
      },
      {
        id: "convert",
        title: "Image & Text Converters",
        subtitle:
          "Turn notebook or whiteboard photos into contrast-enhanced A4 PDFs, export pages as a high-DPI PNG/JPG ZIP archive, or extract .txt / .md text.",
        badge: "Multi-Format",
        highlights: ["Photos → A4 PDF", "High-DPI Image ZIP", ".txt / .md Text Extract"],
        directNoFile: true,
      },
    ],
    privacySectionAria: "Privacy and technical guarantee",
    pillar1Title: "Zero Server & Strict CSP",
    pillar1Before:
      "Open your browser Network tab and you will only see local page assets. The ",
    pillar1After:
      " rule blocks outbound requests to any external server at the browser policy level.",
    pillar2Title: "True Permanent Redaction",
    pillar2Body:
      "Drawing a black rectangle leaves text copyable underneath. True Redaction rasterizes affected pages at high DPI, burns black pixels permanently, and removes the text tree entirely.",
    pillar3Title: "School PCs & Offline PWA",
    pillar3Body:
      "The PDF engine loads dynamically only when you open a file. Service Worker caching keeps the studio working completely offline or behind restricted school firewalls.",
    footerBrand: "KonPLR · BozkırEdu PDF Studio",
    footerMeta:
      "(pdf.bozkiredu.org) · Developer: Deniz Çınar Güven (BozkırAI / BozkırEdu) · MIT License",
    errUnsupportedFile: "Please choose a supported PDF or image (PNG, JPG, WebP).",
    errOpenFilePrefix: "Could not open file:",
    errUnexpected: "An unexpected error occurred while processing the file.",
    errSamplePrefix: "Could not create sample PDF:",
    errSampleUnexpected: "An error occurred while preparing the sample document.",
    docNamePrint: "ID Card & Print A4",
    docNameNew: "New Workspace",
    sampleFileName: "KonPLR-Sample-Notes-and-Agreement.pdf",
  },
};
