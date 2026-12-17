import type { Locale } from "./i18n";
import type { WorkbenchTool } from "../types/pdf";

export interface WorkbenchStrings {
  tabs: Record<WorkbenchTool, { label: string; shortLabel: string }>;
  backHomeAria: string;
  backHomeTitle: string;
  toggleLeftAria: string;
  toggleRightAria: string;
  pageCountSuffix: string;
  localTag: string;
  tablistAria: string;
  undoAria: string;
  redoAria: string;
  lowRamAria: string;
  lowRamOnTitle: string;
  lowRamOffTitle: string;
  themeLightAria: string;
  themeDarkAria: string;
  downloadIdle: string;
  downloadWorking: string;
  downloadDone: string;
  closeLeftAria: string;
  inspectorTitle: string;
  closeRightAria: string;
  // Toasts
  toastUndo: string;
  toastRedo: string;
  toastAddedPages: (n: number) => string;
  toastAddError: string;
  toastBlankAdded: string;
  toastSigInserted: (name: string) => string;
  toastRedactionBurned: (pages: number, dpi: number) => string;
  toastRedactionError: string;
  toastDownloaded: string;
  toastDownloadError: string;
  toastSplitSelected: (n: number) => string;
  toastInvalidRange: string;
  toastSplitParts: (n: number) => string;
  toastSplitAll: (n: number) => string;
  toastNUpDone: (n: number) => string;
  toastCardImgError: string;
  toastCardDone: string;
  toastCardError: string;
  toastPhotosAppended: (n: number) => string;
  toastPhotosDone: (n: number) => string;
  toastZipDone: (n: number, dpi: number, fmt: string) => string;
  toastTextDone: string;
  toastRangeSelected: (n: number) => string;
  toastPagesRemoved: string;
  // ThumbnailRail
  thumbAsideAria: string;
  thumbHeader: (n: number) => string;
  thumbAdd: string;
  thumbAddTitle: string;
  thumbBlank: string;
  thumbBlankTitle: string;
  thumbEmpty: string;
  thumbSelectAria: (n: number) => string;
  thumbRedactionCountTitle: (n: number) => string;
  thumbRotateAria: (n: number) => string;
  thumbRotateTitle: string;
  thumbDeleteAria: (n: number) => string;
  thumbDeleteTitle: string;
  thumbAlt: (n: number) => string;
  thumbPreparing: string;
  thumbMoveUpAria: (n: number) => string;
  thumbMoveUpTitle: string;
  thumbMoveDownAria: (n: number) => string;
  thumbMoveDownTitle: string;
  // PageCanvasStage
  printPreviewAria: string;
  nupPreviewTitle: (n: number) => string;
  idCardPreviewTitle: string;
  nupSheetSummary: (pages: number, sheets: number) => string;
  idCardScaleBadge: string;
  nupPageChip: (n: number) => string;
  nupDocFallback: string;
  nupEmptyPrompt: string;
  idCardFrontLabel: string;
  idCardBackLabel: string;
  canvasSectionAria: string;
  prevPageAria: string;
  nextPageAria: string;
  zoomOutAria: string;
  zoomInAria: string;
  zoomResetTitle: string;
  rotateActiveAria: string;
  canvasEmptyPrompt: string;
  defaultNoteText: string;
  annTextAria: string;
  annSigAlt: string;
  annStampAlt: string;
  annRemoveAria: string;
  redactionSealed: string;
  redactionRemoveAria: string;
  // InspectorPanel
  inspectorAsideAria: string;
  orgHeading: string;
  orgSelected: string;
  orgPresets: { all: string; odd: string; even: string; none: string };
  orgRangePlaceholder: string;
  orgRangeAria: string;
  orgSelectBtn: string;
  orgRotateDeleteLabel: string;
  orgDeleteSelected: (n: number) => string;
  orgBlankLabel: string;
  orgBlankStyles: { plain: string; lined: string; grid: string };
  orgAddBlankBtn: string;
  orgSplitHeading: string;
  orgSplitSelectedBtn: (n: number) => string;
  orgSplitRangeLabel: string;
  orgSplitRangeBtn: string;
  orgSplitEveryBtn: string;
  annHeading: string;
  annSubtitle: string;
  annTools: Record<"select" | "text" | "date" | "check" | "highlight" | "rect" | "arrow", string>;
  annColorLabel: string;
  annFontSizeLabel: (pt: number) => string;
  annSigSectionLabel: string;
  annDrawSigBtn: string;
  annAddStampBtn: string;
  annQuickInsertLabel: string;
  annClearPageBtn: (n: number) => string;
  redHeading: string;
  redDescBefore: string;
  redDescStrong: string;
  redDescAfter: string;
  redActiveCount: string;
  redTotalCount: string;
  redDpiLabel: string;
  redDpi180: string;
  redDpi216: string;
  redDpi300: string;
  redBurnWorking: string;
  redBurnBtn: string;
  redClearPageBtn: string;
  redAutoNote: string;
  polNumHeading: string;
  activeLabel: string;
  polFormatLabel: string;
  polModePageOfTotal: string;
  polModeSimple: string;
  polModeBates: string;
  polPosLabel: string;
  polPositions: Record<"bottom-center" | "bottom-right" | "bottom-left" | "top-right" | "top-center", string>;
  polPrefixLabel: string;
  polStartLabel: string;
  polWmHeading: string;
  polWmPresets: string[];
  polWmTextLabel: string;
  polWmOpacity: (pct: number) => string;
  polWmSize: (pt: number) => string;
  polMetaHeading: string;
  polScrubTitle: string;
  polScrubDesc: string;
  polMetaTitle: string;
  polMetaAuthor: string;
  prtNupTab: string;
  prtCardTab: string;
  prtNupHeading: string;
  prtNupSub: string;
  prtPagesPerSheet: string;
  prtNupOption: (n: number, pct: number) => string;
  prtOrientLabel: string;
  prtOrientAuto: string;
  prtOrientLandscape: string;
  prtOrientPortrait: string;
  prtMarginLabel: (mm: number) => string;
  prtGapLabel: (mm: number) => string;
  prtDrawBorders: string;
  prtExportNupBtn: (n: number) => string;
  prtCardHeading: string;
  prtCardSub: string;
  prtFrontPick: string;
  prtFrontChange: string;
  prtBackPick: string;
  prtBackChange: string;
  prtCardLayoutLabel: string;
  prtCardStacked: string;
  prtCardSideBySide: string;
  prtCardTitleLabel: string;
  prtCardTitlePlaceholder: string;
  prtCardCutMarks: string;
  prtCardContrast: string;
  prtCardExportBtn: string;
  cvtPhotosHeading: string;
  cvtPhotosSub: string;
  cvtPhotosEnhance: string;
  cvtPhotosAppend: string;
  cvtPhotosBtn: string;
  cvtZipHeading: string;
  cvtZipFmtLabel: string;
  cvtZipPng: string;
  cvtZipJpg: string;
  cvtZipBtn: (n: number) => string;
  cvtTextHeading: string;
  cvtTextWorking: string;
  cvtTextBtn: string;
  cvtTextAria: string;
  cvtCopied: string;
  cvtCopy: string;
  cvtDownloadTxt: string;
  cvtDownloadMd: string;
  // SignaturePadModal
  sigModalTitle: string;
  sigModalSub: string;
  sigModalCloseAria: string;
  sigTabHand: string;
  sigTabStamp: string;
  sigInkLabel: string;
  sigInkColors: string[];
  sigThicknessLabel: string;
  sigCanvasAria: string;
  sigPlaceholder: string;
  sigNameLabel: string;
  sigDefaultName: string;
  sigClearBtn: string;
  sigSaveInsertBtn: string;
  sigErrDrawFirst: string;
  sigStampAlt: string;
  sigStampPick: string;
  sigStampChange: string;
  sigStampNameLabel: string;
  sigStampDefaultName: string;
  sigErrStampRead: string;
  sigErrStampFirst: string;
  sigSavedHeading: (n: number) => string;
  sigInsertTitle: (name: string) => string;
  sigDeleteAria: (name: string) => string;
  // Defaults
  defaultNumberPrefix: string;
  defaultWatermarkText: string;
  defaultIdCardLabel: string;
}

export const WORKBENCH_STRINGS: Record<Locale, WorkbenchStrings> = {
  tr: {
    tabs: {
      organize: { label: "Düzenle", shortLabel: "Düzenle" },
      annotate: { label: "İmzala & Yaz", shortLabel: "İmzala" },
      redact: { label: "Güvenli Sansür", shortLabel: "Sansür" },
      polish: { label: "Filigran & Meta", shortLabel: "Filigran" },
      print: { label: "Baskı & Kimlik", shortLabel: "Baskı" },
      convert: { label: "Dönüştür", shortLabel: "Dönüştür" },
    },
    backHomeAria: "Ana araç merkezine dön",
    backHomeTitle: "Ana ekran",
    toggleLeftAria: "Sayfa şeridini aç/kapat",
    toggleRightAria: "Araç ayarlarını aç/kapat",
    pageCountSuffix: "sayfa",
    localTag: "%100 Yerel",
    tablistAria: "PDF çalışma araçları",
    undoAria: "Geri al (Ctrl+Z)",
    redoAria: "Yinele (Ctrl+Y)",
    lowRamAria: "Düşük RAM / Animasyonsuz mod",
    lowRamOnTitle: "Düşük RAM modu açık",
    lowRamOffTitle: "Animasyonsuz / Düşük RAM modu",
    themeLightAria: "Aydınlık tema",
    themeDarkAria: "Koyu tema",
    downloadIdle: "Tek Tıkla İndir",
    downloadWorking: "Hazırlanıyor...",
    downloadDone: "İndirildi",
    closeLeftAria: "Sayfa şeridini kapat",
    inspectorTitle: "Araç Ayarları",
    closeRightAria: "Ayarlar panelini kapat",
    toastUndo: "Son işlem geri alındı.",
    toastRedo: "İşlem yinelendi.",
    toastAddedPages: (n) => `${n} yeni sayfa çalışma masasına eklendi.`,
    toastAddError: "Dosya eklenirken hata oluştu.",
    toastBlankAdded: "Yeni boş A4 not sayfası eklendi.",
    toastSigInserted: (name) => `${name} sayfaya yerleştirildi; sürükleyip konumlandırabilirsin.`,
    toastRedactionBurned: (pages, dpi) =>
      `${pages} sayfadaki sansürler ${dpi} DPI piksellere kalıcı yakıldı; metin ağacı tamamen kazındı.`,
    toastRedactionError: "Piksel sansürü başarısız oldu.",
    toastDownloaded: "PDF yerelde oluşturuldu ve indirildi (0 B sunucu trafiği).",
    toastDownloadError: "PDF dışa aktarılamadı.",
    toastSplitSelected: (n) => `${n} seçili sayfa ayrı PDF olarak indirildi.`,
    toastInvalidRange: "Geçerli bir sayfa aralığı gir (örneğin 1-2; 3-4).",
    toastSplitParts: (n) => `${n} bölüm başarıyla oluşturuldu.`,
    toastSplitAll: (n) => `${n} sayfa ayrı PDF olarak ZIP içine paketlendi.`,
    toastNUpDone: (n) => `${n}-Up fotokopi tasarruf A4 PDF indirildi.`,
    toastCardImgError: "Kart görseli yüklenemedi.",
    toastCardDone: "Gerçek ISO boyutlu Kimlik Kartı A4 PDF indirildi.",
    toastCardError: "Kimlik PDF oluşturulamadı.",
    toastPhotosAppended: (n) => `${n} fotoğraf A4 PDF olarak masaya eklendi.`,
    toastPhotosDone: (n) => `${n} fotoğraftan A4 PDF oluşturuldu ve indirildi.`,
    toastZipDone: (n, dpi, fmt) => `${n} sayfa ${dpi} DPI ${fmt} ZIP olarak indirildi.`,
    toastTextDone: "Tüm sayfalardan metin çıkarıldı.",
    toastRangeSelected: (n) => `${n} sayfa seçildi.`,
    toastPagesRemoved: "Seçili sayfalar kaldırıldı.",
    thumbAsideAria: "Sayfa küçük resimleri",
    thumbHeader: (n) => `Sayfalar (${n})`,
    thumbAdd: "Ekle",
    thumbAddTitle: "Başka PDF veya görsel ekle ve birleştir",
    thumbBlank: "Boş",
    thumbBlankTitle: "Boş not sayfası ekle",
    thumbEmpty: "Henüz sayfa yok. PDF, fotoğraf ekle veya boş not sayfası oluştur.",
    thumbSelectAria: (n) => `Sayfa ${n} seç`,
    thumbRedactionCountTitle: (n) => `${n} sansür alanı`,
    thumbRotateAria: (n) => `Sayfa ${n} saat yönünde 90 derece döndür`,
    thumbRotateTitle: "90° döndür",
    thumbDeleteAria: (n) => `Sayfa ${n} sil`,
    thumbDeleteTitle: "Sayfayı sil",
    thumbAlt: (n) => `Sayfa ${n} küçük resmi`,
    thumbPreparing: "Hazırlanıyor...",
    thumbMoveUpAria: (n) => `Sayfa ${n} yukarı taşı`,
    thumbMoveUpTitle: "Yukarı taşı",
    thumbMoveDownAria: (n) => `Sayfa ${n} aşağı taşı`,
    thumbMoveDownTitle: "Aşağı taşı",
    printPreviewAria: "Baskı ve kimlik A4 canlı önizleme",
    nupPreviewTitle: (n) => `Fotokopi Tasarruf Önizlemesi (${n}-Up A4)`,
    idCardPreviewTitle: "Resmi Evrak Kimlik Kartı A4 Önizlemesi (ISO 85,6 × 53,98 mm)",
    nupSheetSummary: (pages, sheets) => `${pages} sayfa → ${sheets} A4 yaprağı`,
    idCardScaleBadge: "1:1 Gerçek Fiziksel Ölçek",
    nupPageChip: (n) => `Sayfa ${n}`,
    nupDocFallback: "Belge",
    nupEmptyPrompt:
      "N-Up fotokopi tasarruf çıktısı için soldan PDF yükle veya örnek belgeyi aç.",
    idCardFrontLabel: "Ön Yüz (85,6 × 53,98 mm)",
    idCardBackLabel: "Arka Yüz (85,6 × 53,98 mm)",
    canvasSectionAria: "Canlı PDF sayfa tuvali",
    prevPageAria: "Önceki sayfa",
    nextPageAria: "Sonraki sayfa",
    zoomOutAria: "Uzaklaştır",
    zoomInAria: "Yakınlaştır",
    zoomResetTitle: "Yakınlaştırmayı %100 yap",
    rotateActiveAria: "Aktif sayfayı 90 derece döndür",
    canvasEmptyPrompt:
      "Görüntülenecek sayfa yok. Soldaki panelden PDF/görsel ekle veya yeni boş sayfa oluştur.",
    defaultNoteText: "Türkçe not metni...",
    annTextAria: "PDF metin açıklaması",
    annSigAlt: "El yazısı imza",
    annStampAlt: "Kurumsal kaşe",
    annRemoveAria: "Eklemeyi kaldır",
    redactionSealed: "MÜHÜRLENDİ",
    redactionRemoveAria: "Sansür kutusunu kaldır",
    inspectorAsideAria: "Araç ayarları paneli",
    orgHeading: "Sayfa Seçimi ve Yönetim",
    orgSelected: "Seçili sayfa:",
    orgPresets: { all: "Tümü", odd: "Tek", even: "Çift", none: "Temizle" },
    orgRangePlaceholder: "Örn: 1-3, 5",
    orgRangeAria: "Sayfa aralığı seç",
    orgSelectBtn: "Seç",
    orgRotateDeleteLabel: "Döndür ve Sil (Seçili veya Aktif Sayfa)",
    orgDeleteSelected: (n) => `Seçili Sayfaları Sil (${n})`,
    orgBlankLabel: "Boş Not Sayfası Ekle (A4)",
    orgBlankStyles: { plain: "Düz", lined: "Çizgili", grid: "Kareli" },
    orgAddBlankBtn: "Çalışma Masasına Boş Sayfa Ekle",
    orgSplitHeading: "PDF Böl ve Ayır (Split / Extract)",
    orgSplitSelectedBtn: (n) => `Seçili Sayfaları Ayrı PDF İndir (${n})`,
    orgSplitRangeLabel: "Aralık grupları (noktalı virgülle ayır)",
    orgSplitRangeBtn: "ZIP Böl",
    orgSplitEveryBtn: "Her Sayfayı Ayrı PDF Yap (ZIP)",
    annHeading: "Üzerine Yaz, İmzala ve Kaşele",
    annSubtitle: "Aracı seç, sonra sayfa tuvalinde tıklayarak veya sürükleyerek yerleştir.",
    annTools: {
      select: "Taşı / Seç",
      text: "Metin Kutusu",
      date: "Tarih Damgası",
      check: "Onay İşareti ✓",
      highlight: "Fosforlu Vurgu",
      rect: "Dikdörtgen",
      arrow: "Ok Çizimi",
    },
    annColorLabel: "Renk",
    annFontSizeLabel: (pt) => `Yazı Boyutu (${pt}pt)`,
    annSigSectionLabel: "El Yazısı İmza ve Kurumsal Kaşe",
    annDrawSigBtn: "El Yazısı Bézier İmza Çiz",
    annAddStampBtn: "Şeffaf PNG Kurumsal Kaşe Ekle",
    annQuickInsertLabel: "Hızlı Ekle (Cihazdaki IndexedDB Kasası)",
    annClearPageBtn: (n) => `Bu Sayfadaki Eklemeleri Temizle (${n})`,
    redHeading: "Gerçek Kalıcı Karartma",
    redDescBefore:
      "Sayfa tuvalinde gizlenecek T.C. Kimlik No, telefon veya satırın üzerine dikdörtgen çiz. Ardından ",
    redDescStrong: "Piksellere Yak",
    redDescAfter:
      " düğmesine bastığında ilgili sayfa yüksek DPI görsele dönüştürülür, pikseller kalıcı siyaha boyanır ve alttaki metin ağacı tamamen kazınır.",
    redActiveCount: "Aktif sayfadaki kutular:",
    redTotalCount: "Belge toplamı:",
    redDpiLabel: "Piksel Yakma Çözünürlüğü (DPI)",
    redDpi180: "180 DPI (Hızlı ve hafif)",
    redDpi216: "216 DPI (Önerilen — keskin baskı)",
    redDpi300: "300 DPI (Arşiv / yüksek netlik)",
    redBurnWorking: "Piksellere yakılıyor ve mühürleniyor...",
    redBurnBtn: "Piksellere Yak ve Kalıcı Mühürle",
    redClearPageBtn: "Bu Sayfadaki Sansür Kutularını Kaldır",
    redAutoNote:
      "Not: \"Tek Tıkla İndir\" sırasında henüz mühürlenmemiş sansür kutuları da otomatik olarak True Pixel Redaction ile kalıcı yakılır.",
    polNumHeading: "Sayfa & Bates Numaralandırma",
    activeLabel: "Aktif",
    polFormatLabel: "Biçim",
    polModePageOfTotal: "Sayfa 1 / N",
    polModeSimple: "Sadece 1, 2, 3",
    polModeBates: "Bates (BZK-0001)",
    polPosLabel: "Konum",
    polPositions: {
      "bottom-center": "Alt Orta",
      "bottom-right": "Alt Sağ",
      "bottom-left": "Alt Sol",
      "top-right": "Üst Sağ",
      "top-center": "Üst Orta",
    },
    polPrefixLabel: "Ön Ek",
    polStartLabel: "Başlangıç No",
    polWmHeading: "Çapraz Filigran",
    polWmPresets: ["ÖRNEKTİR", "GİZLİ", "TASLAK", "KOPYADIR"],
    polWmTextLabel: "Filigran Metni",
    polWmOpacity: (pct) => `Opaklık (${pct}%)`,
    polWmSize: (pt) => `Boyut (${pt}pt)`,
    polMetaHeading: "Meta Veri Temizleyici",
    polScrubTitle: "Tüm gizli meta verileri tek tıkla sıfırla",
    polScrubDesc:
      "Yazar, oluşturucu yazılım, üretici, anahtar kelimeler ve tarih damgaları çıktı PDF'ten tamamen temizlenir.",
    polMetaTitle: "Belge Başlığı",
    polMetaAuthor: "Yazar",
    prtNupTab: "N-Up Tasarruf",
    prtCardTab: "Kimlik Dizici",
    prtNupHeading: "Fotokopi Tasarruf Modu (N-Up)",
    prtNupSub: "2 veya 4 PDF sayfasını tek bir A4 yaprağına yan yana ızgara halinde dizer.",
    prtPagesPerSheet: "Yaprak Başına Sayfa",
    prtNupOption: (n, pct) => `${n}-Up (%${pct} Tasarruf)`,
    prtOrientLabel: "A4 Yönü",
    prtOrientAuto: "Otomatik (2-Up Yatay, 4-Up Dikey)",
    prtOrientLandscape: "Yatay A4",
    prtOrientPortrait: "Dikey A4",
    prtMarginLabel: (mm) => `Kenar Boşluğu (${mm} mm)`,
    prtGapLabel: (mm) => `Ara Boşluk (${mm} mm)`,
    prtDrawBorders: "Sayfa kenarlarına ince kesim çizgisi ekle",
    prtExportNupBtn: (n) => `${n}-Up A4 PDF İndir`,
    prtCardHeading: "Resmi Evrak Kimlik Kartı A4 Dizici",
    prtCardSub:
      "T.C. Kimlik, öğrenci kartı veya ehliyetin ön-arka fotoğrafını gerçek ISO/IEC 7810 ID-1 boyutunda (85,6 × 53,98 mm) tek A4'e hizalar.",
    prtFrontPick: "Ön Yüz Seç",
    prtFrontChange: "Ön Yüz Değiştir",
    prtBackPick: "Arka Yüz Seç",
    prtBackChange: "Arka Yüz Değiştir",
    prtCardLayoutLabel: "A4 Yerleşimi",
    prtCardStacked: "Alt Alta (Klasik)",
    prtCardSideBySide: "Yan Yana",
    prtCardTitleLabel: "İsteğe Bağlı Üst Başlık",
    prtCardTitlePlaceholder: "Örn: Kimlik Fotokopisi — Yalnızca Kayıt İçindir",
    prtCardCutMarks: "Köşe kesim işaretleri ve ölçü etiketi ekle",
    prtCardContrast: "Fotokopi için otomatik kontrast iyileştir",
    prtCardExportBtn: "Kimlik A4 PDF İndir",
    cvtPhotosHeading: "Defter / Tahta Fotoğrafları → A4 PDF",
    cvtPhotosSub:
      "Çoklu JPG, PNG veya WebP seç; otomatik A4 kenar boşluğu ve kontrast iyileştirmesiyle tek PDF oluştur.",
    cvtPhotosEnhance: "Otomatik beyaz zemin & kontrast iyileştirme",
    cvtPhotosAppend: "İndirmek yerine mevcut çalışma masasına ekle",
    cvtPhotosBtn: "Fotoğrafları Seç ve A4 PDF Yap",
    cvtZipHeading: "PDF → Yüksek DPI Görsel Dizisi (ZIP)",
    cvtZipFmtLabel: "Biçim",
    cvtZipPng: "PNG (Kayıpsız)",
    cvtZipJpg: "JPG (Kompakt)",
    cvtZipBtn: (n) => `Tüm Sayfaları ZIP İndir (${n} sayfa)`,
    cvtTextHeading: "Metin Çıkar (.txt / .md)",
    cvtTextWorking: "Metin çıkarılıyor...",
    cvtTextBtn: "Belgedeki Metni Çıkar",
    cvtTextAria: "Çıkarılan PDF metni",
    cvtCopied: "Kopyalandı",
    cvtCopy: "Kopyala",
    cvtDownloadTxt: ".TXT İndir",
    cvtDownloadMd: ".MD İndir",
    sigModalTitle: "İmza ve Kurumsal Kaşe Kasası",
    sigModalSub: "Şablonlar yalnızca bu cihazdaki IndexedDB deposunda saklanır.",
    sigModalCloseAria: "Pencereyi kapat",
    sigTabHand: "El Yazısı Bézier İmza",
    sigTabStamp: "Şeffaf PNG Kurumsal Kaşe",
    sigInkLabel: "Mürekkep:",
    sigInkColors: ["Siyah Mürekkep", "Lacivert Dolma Kalem", "Koyu Grafit", "Kırmızı Kaşe"],
    sigThicknessLabel: "Kalınlık",
    sigCanvasAria: "El yazısı imza çizim alanı",
    sigPlaceholder:
      "Fare veya parmakla imzanı çiz — çizim hızına göre mürekkep incelir ve kalınlaşır",
    sigNameLabel: "Şablon adı (cihazda saklanır)",
    sigDefaultName: "El Yazısı İmzam",
    sigClearBtn: "Temizle",
    sigSaveInsertBtn: "Kaydet ve Sayfaya Ekle",
    sigErrDrawFirst: "Önce imza alanına bir imza çizmelisin.",
    sigStampAlt: "Seçili kaşe önizlemesi",
    sigStampPick: "Şeffaf PNG Kaşe Yükle",
    sigStampChange: "Başka Kaşe Seç",
    sigStampNameLabel: "Kaşe adı",
    sigStampDefaultName: "Kurumsal Kaşe",
    sigErrStampRead: "Kaşe görseli okunamadı. Şeffaf PNG veya JPG seç.",
    sigErrStampFirst: "Önce şeffaf PNG kaşe görseli seçmelisin.",
    sigSavedHeading: (n) => `Cihazdaki Kayıtlı İmza ve Kaşeler (${n})`,
    sigInsertTitle: (name) => `${name} — sayfaya ekle`,
    sigDeleteAria: (name) => `${name} şablonunu sil`,
    defaultNumberPrefix: "Sayfa",
    defaultWatermarkText: "ÖRNEKTİR",
    defaultIdCardLabel: "Resmi Evrak Kimlik Fotokopisi",
  },
  en: {
    tabs: {
      organize: { label: "Organize", shortLabel: "Organize" },
      annotate: { label: "Sign & Write", shortLabel: "Sign" },
      redact: { label: "True Redaction", shortLabel: "Redact" },
      polish: { label: "Watermark & Meta", shortLabel: "Polish" },
      print: { label: "Print & ID Card", shortLabel: "Print" },
      convert: { label: "Convert", shortLabel: "Convert" },
    },
    backHomeAria: "Back to Tool Hub",
    backHomeTitle: "Home",
    toggleLeftAria: "Toggle page thumbnails rail",
    toggleRightAria: "Toggle tool settings panel",
    pageCountSuffix: "pages",
    localTag: "100% Local",
    tablistAria: "PDF workbench tools",
    undoAria: "Undo (Ctrl+Z)",
    redoAria: "Redo (Ctrl+Y)",
    lowRamAria: "Low RAM / No-Motion mode",
    lowRamOnTitle: "Low RAM mode active",
    lowRamOffTitle: "No-Motion / Low RAM mode",
    themeLightAria: "Light theme",
    themeDarkAria: "Dark theme",
    downloadIdle: "One-Click Download",
    downloadWorking: "Building...",
    downloadDone: "Downloaded",
    closeLeftAria: "Close thumbnails rail",
    inspectorTitle: "Tool Settings",
    closeRightAria: "Close settings panel",
    toastUndo: "Undid last change.",
    toastRedo: "Redid change.",
    toastAddedPages: (n) => `Added ${n} new page(s) to the workbench.`,
    toastAddError: "Failed to add file.",
    toastBlankAdded: "Inserted a new blank A4 note page.",
    toastSigInserted: (name) => `Placed ${name} on the page; drag to reposition.`,
    toastRedactionBurned: (pages, dpi) =>
      `Burned redactions on ${pages} page(s) at ${dpi} DPI; underlying text tree permanently erased.`,
    toastRedactionError: "Pixel redaction failed.",
    toastDownloaded: "PDF built and downloaded locally (0 B server traffic).",
    toastDownloadError: "Could not export PDF.",
    toastSplitSelected: (n) => `Downloaded ${n} selected page(s) as a separate PDF.`,
    toastInvalidRange: "Enter a valid page range (e.g. 1-2; 3-4).",
    toastSplitParts: (n) => `Created ${n} split document(s).`,
    toastSplitAll: (n) => `Bundled ${n} individual page PDFs into a ZIP.`,
    toastNUpDone: (n) => `Downloaded ${n}-Up photocopy saver A4 PDF.`,
    toastCardImgError: "Could not load card image.",
    toastCardDone: "Downloaded real ISO-size ID Card A4 PDF.",
    toastCardError: "Could not build ID Card PDF.",
    toastPhotosAppended: (n) => `Added ${n} photo(s) as A4 pages to the workbench.`,
    toastPhotosDone: (n) => `Built and downloaded A4 PDF from ${n} photo(s).`,
    toastZipDone: (n, dpi, fmt) => `Downloaded ${n} pages as ${dpi} DPI ${fmt} ZIP.`,
    toastTextDone: "Extracted text from all pages.",
    toastRangeSelected: (n) => `Selected ${n} page(s).`,
    toastPagesRemoved: "Removed selected pages.",
    thumbAsideAria: "Page thumbnails",
    thumbHeader: (n) => `Pages (${n})`,
    thumbAdd: "Add",
    thumbAddTitle: "Add another PDF or image to merge",
    thumbBlank: "Blank",
    thumbBlankTitle: "Insert blank note page",
    thumbEmpty: "No pages yet. Add a PDF, photo, or blank note page.",
    thumbSelectAria: (n) => `Select page ${n}`,
    thumbRedactionCountTitle: (n) => `${n} redaction box(es)`,
    thumbRotateAria: (n) => `Rotate page ${n} clockwise 90 degrees`,
    thumbRotateTitle: "Rotate 90°",
    thumbDeleteAria: (n) => `Delete page ${n}`,
    thumbDeleteTitle: "Delete page",
    thumbAlt: (n) => `Page ${n} thumbnail`,
    thumbPreparing: "Rendering...",
    thumbMoveUpAria: (n) => `Move page ${n} up`,
    thumbMoveUpTitle: "Move up",
    thumbMoveDownAria: (n) => `Move page ${n} down`,
    thumbMoveDownTitle: "Move down",
    printPreviewAria: "Print and ID Card A4 live preview",
    nupPreviewTitle: (n) => `Photocopy Saver Preview (${n}-Up A4)`,
    idCardPreviewTitle: "Official ID Card A4 Preview (ISO 85.6 × 53.98 mm)",
    nupSheetSummary: (pages, sheets) => `${pages} pages → ${sheets} A4 sheet(s)`,
    idCardScaleBadge: "1:1 Exact Physical Scale",
    nupPageChip: (n) => `Page ${n}`,
    nupDocFallback: "Document",
    nupEmptyPrompt:
      "Add a PDF from the left rail or open the sample document for N-Up preview.",
    idCardFrontLabel: "Front Side (85.6 × 53.98 mm)",
    idCardBackLabel: "Back Side (85.6 × 53.98 mm)",
    canvasSectionAria: "Live PDF page canvas",
    prevPageAria: "Previous page",
    nextPageAria: "Next page",
    zoomOutAria: "Zoom out",
    zoomInAria: "Zoom in",
    zoomResetTitle: "Reset zoom to 100%",
    rotateActiveAria: "Rotate active page 90 degrees",
    canvasEmptyPrompt:
      "No pages to display. Add a PDF or image from the left rail, or insert a blank page.",
    defaultNoteText: "Annotation note...",
    annTextAria: "PDF text annotation",
    annSigAlt: "Handwritten signature",
    annStampAlt: "Corporate stamp",
    annRemoveAria: "Remove annotation",
    redactionSealed: "SEALED",
    redactionRemoveAria: "Remove redaction box",
    inspectorAsideAria: "Tool settings panel",
    orgHeading: "Page Selection & Organization",
    orgSelected: "Selected pages:",
    orgPresets: { all: "All", odd: "Odd", even: "Even", none: "Clear" },
    orgRangePlaceholder: "e.g. 1-3, 5",
    orgRangeAria: "Select page range",
    orgSelectBtn: "Select",
    orgRotateDeleteLabel: "Rotate & Delete (Selected or Active Page)",
    orgDeleteSelected: (n) => `Delete Selected Pages (${n})`,
    orgBlankLabel: "Insert Blank Note Page (A4)",
    orgBlankStyles: { plain: "Plain", lined: "Lined", grid: "Grid" },
    orgAddBlankBtn: "Insert Blank Page into Desk",
    orgSplitHeading: "Split & Extract PDF",
    orgSplitSelectedBtn: (n) => `Download Selected as PDF (${n})`,
    orgSplitRangeLabel: "Range groups (semicolon separated)",
    orgSplitRangeBtn: "Split ZIP",
    orgSplitEveryBtn: "Split Every Page into ZIP",
    annHeading: "Annotate, Sign & Stamp",
    annSubtitle: "Choose a tool, then click or drag directly on the page canvas.",
    annTools: {
      select: "Move / Select",
      text: "Text Box",
      date: "Date Stamp",
      check: "Checkmark ✓",
      highlight: "Highlighter",
      rect: "Rectangle",
      arrow: "Arrow",
    },
    annColorLabel: "Color",
    annFontSizeLabel: (pt) => `Font Size (${pt}pt)`,
    annSigSectionLabel: "Handwritten Signature & Stamp",
    annDrawSigBtn: "Draw Bezier Handwritten Signature",
    annAddStampBtn: "Add Transparent PNG Stamp",
    annQuickInsertLabel: "Quick Insert (Local IndexedDB Vault)",
    annClearPageBtn: (n) => `Clear Annotations on Page (${n})`,
    redHeading: "True Pixel Redaction",
    redDescBefore:
      "Draw boxes over ID numbers, phone lines, or confidential rows on the canvas. Clicking ",
    redDescStrong: "Burn Pixels",
    redDescAfter:
      " rasterizes affected pages at high DPI, permanently burns solid black pixels, and erases the underlying text tree.",
    redActiveCount: "Boxes on active page:",
    redTotalCount: "Document total:",
    redDpiLabel: "Pixel Burn Resolution (DPI)",
    redDpi180: "180 DPI (Fast & compact)",
    redDpi216: "216 DPI (Recommended — crisp print)",
    redDpi300: "300 DPI (Archival / ultra sharp)",
    redBurnWorking: "Burning pixels and sealing...",
    redBurnBtn: "Burn Pixels & Permanently Seal",
    redClearPageBtn: "Clear Redaction Boxes on Page",
    redAutoNote:
      "Note: Any unsealed redaction boxes are also automatically rasterized via True Pixel Redaction during One-Click Download.",
    polNumHeading: "Page & Bates Numbering",
    activeLabel: "Enabled",
    polFormatLabel: "Format",
    polModePageOfTotal: "Page 1 / N",
    polModeSimple: "Simple 1, 2, 3",
    polModeBates: "Bates (BZK-0001)",
    polPosLabel: "Position",
    polPositions: {
      "bottom-center": "Bottom Center",
      "bottom-right": "Bottom Right",
      "bottom-left": "Bottom Left",
      "top-right": "Top Right",
      "top-center": "Top Center",
    },
    polPrefixLabel: "Prefix",
    polStartLabel: "Start No.",
    polWmHeading: "Diagonal Watermark",
    polWmPresets: ["SAMPLE", "CONFIDENTIAL", "DRAFT", "COPY"],
    polWmTextLabel: "Watermark Text",
    polWmOpacity: (pct) => `Opacity (${pct}%)`,
    polWmSize: (pt) => `Size (${pt}pt)`,
    polMetaHeading: "Metadata Scrubber",
    polScrubTitle: "Wipe all hidden metadata in one click",
    polScrubDesc:
      "Clears Author, Creator, Producer, Keywords, and timestamps completely from the exported PDF.",
    polMetaTitle: "Document Title",
    polMetaAuthor: "Author",
    prtNupTab: "N-Up Saver",
    prtCardTab: "ID Card A4",
    prtNupHeading: "Photocopy Saver Mode (N-Up)",
    prtNupSub: "Arranges 2 or 4 PDF pages side by side on a single A4 sheet.",
    prtPagesPerSheet: "Pages per Sheet",
    prtNupOption: (n, pct) => `${n}-Up (Save ${pct}%)`,
    prtOrientLabel: "A4 Orientation",
    prtOrientAuto: "Auto (2-Up Landscape, 4-Up Portrait)",
    prtOrientLandscape: "Landscape A4",
    prtOrientPortrait: "Portrait A4",
    prtMarginLabel: (mm) => `Margin (${mm} mm)`,
    prtGapLabel: (mm) => `Gap (${mm} mm)`,
    prtDrawBorders: "Draw thin crop borders around each page",
    prtExportNupBtn: (n) => `Download ${n}-Up A4 PDF`,
    prtCardHeading: "Official ID Card A4 Arranger",
    prtCardSub:
      "Aligns front and back photos of ID, student card, or license at exact ISO/IEC 7810 ID-1 physical size (85.6 × 53.98 mm) on A4.",
    prtFrontPick: "Select Front",
    prtFrontChange: "Replace Front",
    prtBackPick: "Select Back",
    prtBackChange: "Replace Back",
    prtCardLayoutLabel: "A4 Arrangement",
    prtCardStacked: "Stacked (Classic)",
    prtCardSideBySide: "Side by Side",
    prtCardTitleLabel: "Optional Header Title",
    prtCardTitlePlaceholder: "e.g. ID Card Copy — For Verification Only",
    prtCardCutMarks: "Include corner crop marks & dimensions",
    prtCardContrast: "Auto-enhance contrast for photocopy",
    prtCardExportBtn: "Download ID Card A4 PDF",
    cvtPhotosHeading: "Notebook / Whiteboard Photos → A4 PDF",
    cvtPhotosSub:
      "Choose multiple JPG, PNG, or WebP photos to build an A4 PDF with clean margins and contrast enhancement.",
    cvtPhotosEnhance: "Auto white-point & contrast enhancement",
    cvtPhotosAppend: "Append to current workbench instead of downloading",
    cvtPhotosBtn: "Select Photos & Build A4 PDF",
    cvtZipHeading: "PDF → High-DPI Image Archive (ZIP)",
    cvtZipFmtLabel: "Format",
    cvtZipPng: "PNG (Lossless)",
    cvtZipJpg: "JPG (Compact)",
    cvtZipBtn: (n) => `Download All Pages as ZIP (${n})`,
    cvtTextHeading: "Extract Text (.txt / .md)",
    cvtTextWorking: "Extracting text...",
    cvtTextBtn: "Extract Document Text",
    cvtTextAria: "Extracted PDF text",
    cvtCopied: "Copied",
    cvtCopy: "Copy",
    cvtDownloadTxt: "Download .TXT",
    cvtDownloadMd: "Download .MD",
    sigModalTitle: "Signature & Stamp Vault",
    sigModalSub: "Templates are saved exclusively in this browser's IndexedDB.",
    sigModalCloseAria: "Close dialog",
    sigTabHand: "Handwritten Bezier Signature",
    sigTabStamp: "Transparent PNG Stamp",
    sigInkLabel: "Ink:",
    sigInkColors: ["Black Ink", "Navy Fountain Pen", "Dark Graphite", "Red Stamp"],
    sigThicknessLabel: "Width",
    sigCanvasAria: "Handwritten signature pad",
    sigPlaceholder:
      "Draw your signature with mouse or touch — stroke width adapts to speed",
    sigNameLabel: "Template name (stored on device)",
    sigDefaultName: "My Handwritten Signature",
    sigClearBtn: "Clear",
    sigSaveInsertBtn: "Save & Place on Page",
    sigErrDrawFirst: "Please draw a signature first.",
    sigStampAlt: "Selected stamp preview",
    sigStampPick: "Upload Transparent PNG Stamp",
    sigStampChange: "Choose Another Stamp",
    sigStampNameLabel: "Stamp name",
    sigStampDefaultName: "Official Stamp",
    sigErrStampRead: "Could not read stamp image. Choose a PNG or JPG file.",
    sigErrStampFirst: "Please upload a PNG stamp image first.",
    sigSavedHeading: (n) => `Saved Signatures & Stamps on Device (${n})`,
    sigInsertTitle: (name) => `${name} — place on page`,
    sigDeleteAria: (name) => `Delete ${name} template`,
    defaultNumberPrefix: "Page",
    defaultWatermarkText: "SAMPLE",
    defaultIdCardLabel: "Official ID Card Photocopy",
  },
};
