import type { JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import type { ResolvedTheme, ThemePresetId, WorkbenchTool } from "../types/pdf";
import { THEME_PRESETS } from "../lib/theme";
import { BrandWordmark } from "./BrandWordmark";
import {
  IconFileText,
  IconImage,
  IconLayers,
  IconLoader,
  IconLock,
  IconMoon,
  IconPenTool,
  IconPrinter,
  IconShieldAlert,
  IconSparkles,
  IconStamp,
  IconSun,
  IconUpload,
  IconWifiOff,
  IconZap,
} from "./Icons";

interface LandingHubProps {
  themePreset: ThemePresetId;
  resolvedTheme: ResolvedTheme;
  lowRam: boolean;
  isOnline: boolean;
  isLoadingSample: boolean;
  onToggleTheme: (origin?: { x: number; y: number }) => void;
  onSelectPreset: (id: ThemePresetId, origin?: { x: number; y: number }) => void;
  onToggleLowRam: () => void;
  onOpenFiles: (files: File[], initialTool?: WorkbenchTool) => void;
  onOpenSample: (initialTool?: WorkbenchTool) => void;
  onOpenToolDirectly: (tool: WorkbenchTool) => void;
}

interface ToolCardDef {
  id: WorkbenchTool;
  title: string;
  subtitle: string;
  badge: string;
  icon: (p: { size?: number; class?: string }) => JSX.Element;
  highlights: string[];
  directNoFile?: boolean;
}

const TOOL_CARDS: ToolCardDef[] = [
  {
    id: "organize",
    title: "Birleştir ve Sayfa Yönet",
    subtitle:
      "Birden fazla PDF ve görseli tek masada topla; sürükleyip sırala, 90°/180°/270° döndür, aralık seçip böl veya boş not sayfası ekle.",
    badge: "Sınırsız Sayfa",
    icon: IconLayers,
    highlights: ["Çoklu PDF + Görsel", "Sürükle-Sırala (FLIP)", "Aralıkla Bölme (Split)"],
  },
  {
    id: "annotate",
    title: "İmzala ve Üzerine Yaz",
    subtitle:
      "Türkçe karakter uyumlu metin kutusu, tarih damgası, onay işareti, fosforlu vurgu, ok/kutu çizimi, el yazısı Bézier imza ve PNG kaşe ekle.",
    badge: "Yerel İmza Kasası",
    icon: IconPenTool,
    highlights: ["Hız Duyarlı El Yazısı", "Şeffaf PNG Kaşe", "IndexedDB Şablonlar"],
  },
  {
    id: "redact",
    title: "Güvenli Sansür (True Redaction)",
    subtitle:
      "T.C. kimlik no veya telefon gibi satırları piksellere yakarak kalıcı karart. Metin ağacından tamamen kazınır; kopyala-yapıştır sızıntısı olmaz.",
    badge: "İmza Özellik",
    icon: IconShieldAlert,
    highlights: ["Piksel Yakma (216-300 DPI)", "Sıfır Metin Sızıntısı", "Mühürleme Doğrulaması"],
  },
  {
    id: "polish",
    title: "Numara, Filigran ve Meta Veri",
    subtitle:
      "Sayfa veya Bates numarası bas, çapraz yarı saydam filigran ekle ve gizli yazar/yazılım/tarih meta verilerini tek tıkla sıfırla.",
    badge: "Resmi Evrak",
    icon: IconStamp,
    highlights: ["Sayfa 1 / N & Bates", "Çapraz Filigran", "Meta Veri Temizleyici"],
  },
  {
    id: "print",
    title: "Baskı Tasarruf ve Kimlik Dizici",
    subtitle:
      "2 veya 4 sayfayı tek A4 yaprağına fotokopi tasarruflu diz ya da kimlik, öğrenci kartı ve ehliyetin ön-arkasını gerçek boyutta A4'e yerleştir.",
    badge: "İmza Özellik",
    icon: IconPrinter,
    highlights: ["2-Up / 4-Up A4 Izgara", "ISO 85,6×53,98 mm Kart", "Kesim İşaretli Çıktı"],
    directNoFile: true,
  },
  {
    id: "convert",
    title: "Görsel ve Metin Dönüştür",
    subtitle:
      "Defter veya tahta fotoğraflarını kontrast iyileştirmeli A4 PDF yap, sayfaları yüksek DPI PNG/JPG ZIP al ya da düz metni .txt / .md çıkar.",
    badge: "Çoklu Biçim",
    icon: IconImage,
    highlights: ["Tahta/Defter → A4 PDF", "Yüksek DPI ZIP", ".txt / .md Metin Çıkar"],
    directNoFile: true,
  },
];

export function LandingHub({
  themePreset,
  resolvedTheme,
  lowRam,
  isOnline,
  isLoadingSample,
  onToggleTheme,
  onSelectPreset,
  onToggleLowRam,
  onOpenFiles,
  onOpenSample,
  onOpenToolDirectly,
}: LandingHubProps): JSX.Element {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [pendingTool, setPendingTool] = useState<WorkbenchTool>("organize");
  const [presetMenuOpen, setPresetMenuOpen] = useState(false);
  const dragDepthRef = useRef(0);

  useEffect(() => {
    const onDragEnter = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes("Files")) return;
      e.preventDefault();
      dragDepthRef.current += 1;
      setIsDragging(true);
    };
    const onDragOver = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes("Files")) return;
      e.preventDefault();
    };
    const onDragLeave = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes("Files")) return;
      e.preventDefault();
      dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
      if (dragDepthRef.current === 0) setIsDragging(false);
    };
    const onDrop = (e: DragEvent) => {
      e.preventDefault();
      dragDepthRef.current = 0;
      setIsDragging(false);
      const files = Array.from(e.dataTransfer?.files ?? []);
      if (files.length > 0) {
        onOpenFiles(files, pendingTool);
      }
    };

    window.addEventListener("dragenter", onDragEnter);
    window.addEventListener("dragover", onDragOver);
    window.addEventListener("dragleave", onDragLeave);
    window.addEventListener("drop", onDrop);
    return () => {
      window.removeEventListener("dragenter", onDragEnter);
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("dragleave", onDragLeave);
      window.removeEventListener("drop", onDrop);
    };
  }, [onOpenFiles, pendingTool]);

  const handleCardPointerMove = (e: MouseEvent) => {
    if (lowRam) return;
    const target = e.currentTarget as HTMLElement;
    const rect = target.getBoundingClientRect();
    target.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    target.style.setProperty("--my", `${e.clientY - rect.top}px`);
  };

  const triggerPicker = (tool: WorkbenchTool) => {
    setPendingTool(tool);
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: Event) => {
    const input = e.currentTarget as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    if (files.length > 0) {
      onOpenFiles(files, pendingTool);
    }
    input.value = "";
  };

  return (
    <div class="flex min-h-dvh flex-col">
      <a href="#main-content" class="skip-link">
        İçeriğe atla
      </a>

      {/* Editorial Sticky Header */}
      <header
        class="glass-header sticky top-0 z-30 border-b"
        style={{ borderColor: "var(--border-hairline)" }}
      >
        <div class="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <div class="flex items-center gap-3">
            <BrandWordmark resolvedTheme={resolvedTheme} />
            <span
              class="hidden items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium md:inline-flex"
              style={{
                borderColor: "var(--border-hairline)",
                backgroundColor: "var(--surface-subtle)",
                color: "var(--ink-secondary)",
              }}
              title="Dosyalar sunucuya yüklenmez; CSP connect-src yalnızca yerel kaynaklara izin verir."
            >
              <IconLock size={13} />
              <span>%100 Yerel · 0 B Ağ</span>
            </span>
            {!isOnline && (
              <span
                class="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium"
                style={{
                  borderColor: "var(--border-strong)",
                  backgroundColor: "var(--surface-subtle)",
                }}
              >
                <IconWifiOff size={13} />
                <span>Çevrimdışı</span>
              </span>
            )}
          </div>

          <div class="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleLowRam}
              aria-pressed={lowRam}
              class="pressable btn-subtle inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold"
              title="Animasyonları ve cam efektlerini kapatarak okul veya düşük RAM cihazlarda hafif modda çalış"
            >
              <IconZap size={14} />
              <span class="hidden sm:inline">
                {lowRam ? "Düşük RAM: Açık" : "Animasyonsuz Mod"}
              </span>
            </button>

            {/* Theme Preset Picker */}
            <div class="relative">
              <button
                type="button"
                onClick={() => setPresetMenuOpen((v) => !v)}
                aria-expanded={presetMenuOpen}
                aria-haspopup="menu"
                aria-label="Tema paleti seç"
                class="pressable btn-subtle hidden items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold sm:inline-flex"
              >
                <span class="flex items-center gap-0.5" aria-hidden="true">
                  {THEME_PRESETS.find((t) => t.id === themePreset)?.swatches.map(
                    (c, idx) => (
                      <span
                        key={idx}
                        class="inline-block h-2.5 w-2.5 rounded-full border"
                        style={{
                          backgroundColor: c,
                          borderColor: "var(--border-hairline)",
                        }}
                      />
                    )
                  )}
                </span>
                <span>Palet</span>
              </button>

              {presetMenuOpen && (
                <div
                  role="menu"
                  class="panel-frame absolute end-0 top-11 z-40 w-52 p-1.5"
                >
                  {THEME_PRESETS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      role="menuitemradio"
                      aria-checked={themePreset === t.id}
                      onClick={(e) => {
                        setPresetMenuOpen(false);
                        onSelectPreset(t.id, { x: e.clientX, y: e.clientY });
                      }}
                      class="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-xs font-medium transition-colors"
                      style={{
                        backgroundColor:
                          themePreset === t.id
                            ? "var(--surface-elevated)"
                            : "transparent",
                      }}
                    >
                      <span>{t.name}</span>
                      <span class="flex items-center gap-1" aria-hidden="true">
                        {t.swatches.map((s, idx) => (
                          <span
                            key={idx}
                            class="h-3 w-3 rounded-full border"
                            style={{
                              backgroundColor: s,
                              borderColor: "var(--border-hairline)",
                            }}
                          />
                        ))}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={(e) =>
                onToggleTheme({ x: e.clientX, y: e.clientY })
              }
              aria-label={
                resolvedTheme === "dark"
                  ? "Aydınlık temaya geç"
                  : "Koyu temaya geç"
              }
              class="pressable btn-subtle inline-flex h-9 w-9 items-center justify-center"
              title="Tema değiştir (dairesel geçiş)"
            >
              {resolvedTheme === "dark" ? (
                <IconSun size={16} />
              ) : (
                <IconMoon size={16} />
              )}
            </button>
          </div>
        </div>
      </header>

      <main id="main-content" class="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:py-14">
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".pdf,application/pdf,image/png,image/jpeg,image/webp"
          class="hidden"
          onChange={handleFileChange}
          aria-label="PDF veya görsel dosyası seç"
        />

        {/* Editorial Hero + Magnetic Dropzone */}
        <section class="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
          <div class="space-y-5 lg:col-span-6">
            <div class="flex flex-wrap items-center gap-2">
              <span
                class="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium"
                style={{
                  borderColor: "var(--border-hairline)",
                  backgroundColor: "var(--surface-subtle)",
                  color: "var(--ink-secondary)",
                }}
              >
                <span
                  class="inline-block h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: "var(--border-strong)" }}
                  aria-hidden="true"
                />
                Ücretsiz · Reklamsız · Dosya limiti yok · Çevrimdışı PWA
              </span>
            </div>

            <h1 class="text-3xl leading-[1.08] tracking-tight sm:text-5xl">
              <span class="brand-light">KonPLR ile dosyaların cihazında kalır. </span>
              <span class="brand-emphasis pe-1.5">Tarayıcı içi</span>{" "}
              <span class="brand-light">PDF stüdyosu.</span>
            </h1>

            <p
              class="max-w-xl text-sm leading-relaxed sm:text-base"
              style={{ color: "var(--ink-secondary)" }}
            >
              Birleştir, böl, el yazısıyla imzala, piksellere yakarak kalıcı sansürle ve
              fotokopi tasarruflu A4 çıktılar hazırla.{" "}
              <strong style={{ color: "var(--ink-primary)" }}>
                Sunucuya tek bayt bile yüklenmez;
              </strong>{" "}
              kimlik fotokopisi, sınav kâğıdı ve resmi sözleşmeler yalnızca kendi tarayıcının
              belleğinde işlenir.
            </p>

            <div class="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => triggerPicker("organize")}
                class="pressable btn-ink inline-flex items-center gap-2 px-5 py-3 text-sm font-bold"
              >
                <IconUpload size={16} />
                <span>PDF veya Görsel Seç</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenSample("organize")}
                disabled={isLoadingSample}
                class="pressable btn-outline inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold"
              >
                {isLoadingSample ? (
                  <IconLoader size={16} />
                ) : (
                  <IconSparkles size={16} />
                )}
                <span>
                  {isLoadingSample
                    ? "Örnek belge hazırlanıyor..."
                    : "4 Sayfalık Türkçe Örnek Belgeyi Aç"}
                </span>
              </button>
            </div>

            <div
              class="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs"
              style={{ color: "var(--ink-muted)" }}
            >
              <span class="font-mono-code">CSP connect-src 'self'</span>
              <span>·</span>
              <span>Yerel PDF.js Worker</span>
              <span>·</span>
              <span>MIT Açık Kaynak</span>
            </div>
          </div>

          {/* Right: Magnetic Breathing Dropzone */}
          <div class="lg:col-span-6">
            <div
              role="region"
              aria-label="Dosya bırakma alanı"
              class={`panel-frame relative p-6 sm:p-8 ${
                isDragging ? "dropzone-active" : ""
              }`}
              style={{
                backgroundColor: isDragging
                  ? "var(--surface-subtle)"
                  : "var(--surface-page)",
                transition: "background-color 180ms ease",
              }}
            >
              <div class="dropzone-halo" aria-hidden="true" />

              <div
                class="flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors"
                style={{
                  borderColor: isDragging
                    ? "var(--border-strong)"
                    : "var(--border-hairline)",
                  backgroundColor: "var(--surface-subtle)",
                }}
              >
                <div
                  class="mb-4 flex h-14 w-14 items-center justify-center rounded-xl border"
                  style={{
                    borderColor: "var(--border-strong)",
                    backgroundColor: "var(--surface-page)",
                    transform: isDragging ? "scale(1.08)" : "scale(1)",
                    transition: "transform 240ms var(--spring-tab)",
                  }}
                >
                  <IconFileText size={26} />
                </div>

                <h2 class="text-base font-bold tracking-tight sm:text-lg">
                  {isDragging
                    ? "Bırak ve yerel stüdyoyu aç"
                    : "PDF veya fotoğrafları buraya sürükle"}
                </h2>
                <p
                  class="mt-1.5 max-w-sm text-xs leading-relaxed sm:text-sm"
                  style={{ color: "var(--ink-secondary)" }}
                >
                  Birden fazla PDF, PNG, JPG veya WebP dosyasını aynı anda bırakabilirsin.
                  Dosya boyutu ya da sayfa sayısı sınırı yoktur.
                </p>

                <div class="mt-5 flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => triggerPicker("organize")}
                    class="pressable btn-ink px-4 py-2 text-xs font-bold"
                  >
                    Dosya Gözat
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenToolDirectly("print")}
                    class="pressable btn-subtle px-3.5 py-2 text-xs font-semibold"
                  >
                    Kimlik A4 Diziciyi Aç
                  </button>
                </div>

                <div
                  class="mt-6 grid w-full grid-cols-3 gap-2 border-t pt-4 text-left text-[11px]"
                  style={{
                    borderColor: "var(--border-hairline)",
                    color: "var(--ink-muted)",
                  }}
                >
                  <div>
                    <div class="font-mono-code font-bold" style={{ color: "var(--ink-primary)" }}>
                      0 Bayt
                    </div>
                    <div>Sunucu yüklemesi</div>
                  </div>
                  <div>
                    <div class="font-mono-code font-bold" style={{ color: "var(--ink-primary)" }}>
                      Lazy Motor
                    </div>
                    <div>Açılışta yüklenmez</div>
                  </div>
                  <div>
                    <div class="font-mono-code font-bold" style={{ color: "var(--ink-primary)" }}>
                      IndexedDB
                    </div>
                    <div>Yerel imza şablonu</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Tool Hub Grid */}
        <section aria-labelledby="tools-heading" class="mt-14 sm:mt-16">
          <div class="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="tools-heading" class="text-xl font-bold tracking-tight sm:text-2xl">
                Araç Merkezi
              </h2>
              <p class="mt-1 text-sm" style={{ color: "var(--ink-secondary)" }}>
                İstediğin aracı seç; dosya seçerek ya da hazır 4 sayfalık Türkçe örnek belgeyle hemen başla.
              </p>
            </div>
            <span
              class="font-mono-code rounded-md border px-2.5 py-1 text-xs"
              style={{
                borderColor: "var(--border-hairline)",
                backgroundColor: "var(--surface-subtle)",
                color: "var(--ink-secondary)",
              }}
            >
              6 modül · tek çalışma masası
            </span>
          </div>

          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {TOOL_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <article
                  key={card.id}
                  onMouseMove={handleCardPointerMove}
                  class="surface-card spotlight-card flex flex-col justify-between p-5"
                >
                  <div>
                    <div class="mb-3.5 flex items-center justify-between gap-2">
                      <span
                        class="flex h-10 w-10 items-center justify-center rounded-lg border"
                        style={{
                          borderColor: "var(--border-hairline)",
                          backgroundColor: "var(--surface-subtle)",
                        }}
                      >
                        <Icon size={19} />
                      </span>
                      <span
                        class="font-mono-code rounded-md border px-2 py-0.5 text-[11px] font-semibold"
                        style={{
                          borderColor:
                            card.badge === "İmza Özellik"
                              ? "var(--border-strong)"
                              : "var(--border-hairline)",
                          backgroundColor:
                            card.badge === "İmza Özellik"
                              ? "var(--inv-bg)"
                              : "var(--surface-subtle)",
                          color:
                            card.badge === "İmza Özellik"
                              ? "var(--inv-ink)"
                              : "var(--ink-secondary)",
                        }}
                      >
                        {card.badge}
                      </span>
                    </div>

                    <h3 class="text-base font-bold tracking-tight">
                      {card.title}
                    </h3>
                    <p
                      class="mt-1.5 text-xs leading-relaxed sm:text-[13px]"
                      style={{ color: "var(--ink-secondary)" }}
                    >
                      {card.subtitle}
                    </p>

                    <ul class="mt-4 flex flex-wrap gap-1.5">
                      {card.highlights.map((item) => (
                        <li
                          key={item}
                          class="rounded border px-2 py-0.5 text-[11px] font-medium"
                          style={{
                            borderColor: "var(--border-hairline)",
                            backgroundColor: "var(--surface-subtle)",
                            color: "var(--ink-secondary)",
                          }}
                        >
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div class="mt-5 flex items-center gap-2 border-t pt-3.5" style={{ borderColor: "var(--border-hairline)" }}>
                    {card.directNoFile ? (
                      <button
                        type="button"
                        onClick={() => onOpenToolDirectly(card.id)}
                        class="pressable btn-ink flex-1 px-3 py-2 text-xs font-bold"
                      >
                        Aracı Aç
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => triggerPicker(card.id)}
                        class="pressable btn-ink flex-1 px-3 py-2 text-xs font-bold"
                      >
                        Dosya ile Başla
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onOpenSample(card.id)}
                      disabled={isLoadingSample}
                      class="pressable btn-subtle px-3 py-2 text-xs font-semibold"
                    >
                      Örnek PDF
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Privacy & Architecture Strip */}
        <section
          aria-label="Gizlilik ve teknik garanti"
          class="panel-frame mt-14 grid grid-cols-1 gap-6 p-6 sm:grid-cols-3"
        >
          <div>
            <h3 class="text-sm font-bold">Sıfır Sunucu ve Sıkı CSP</h3>
            <p class="mt-1 text-xs leading-relaxed" style={{ color: "var(--ink-secondary)" }}>
              Tarayıcı geliştirici araçlarının Ağ (Network) sekmesini açtığında yalnızca kendi
              sayfanı görürsün. <code class="font-mono-code">connect-src 'self'</code> kuralı
              herhangi bir harici sunucuya veri çıkışını teknik olarak engeller.
            </p>
          </div>
          <div>
            <h3 class="text-sm font-bold">Gerçek Kalıcı Sansür</h3>
            <p class="mt-1 text-xs leading-relaxed" style={{ color: "var(--ink-secondary)" }}>
              Siyah kutu çizmek metni gizlemez; alttaki yazı kopyalanabilir. Güvenli Sansür
              modumuz ilgili sayfayı yüksek DPI görsele dönüştürüp pikselleri kalıcı yakar ve
              metin katmanını tamamen siler.
            </p>
          </div>
          <div>
            <h3 class="text-sm font-bold">Okul Bilgisayarları ve Çevrimdışı PWA</h3>
            <p class="mt-1 text-xs leading-relaxed" style={{ color: "var(--ink-secondary)" }}>
              PDF motoru yalnızca dosya açıldığında dinamik olarak yüklenir. Service Worker
              önbelleği sayesinde internetsiz ortamda veya MEB filtreli okul ağında sorunsuz
              çalışır.
            </p>
          </div>
        </section>
      </main>

      {/* BozkırEdu Footer */}
      <footer
        class="mt-12 border-t py-6 text-xs"
        style={{
          borderColor: "var(--border-hairline)",
          color: "var(--ink-muted)",
        }}
      >
        <div class="mx-auto flex max-w-6xl flex-col items-start justify-between gap-3 px-4 sm:flex-row sm:items-center sm:px-6">
          <div>
            <strong style={{ color: "var(--ink-primary)" }}>
              KonPLR · BozkırEdu PDF Stüdyosu
            </strong>{" "}
            (pdf.bozkiredu.org) · Geliştirici: Deniz Çınar Güven (BozkırAI / BozkırEdu) · MIT Lisansı
          </div>
          <div class="flex items-center gap-4">
            <a
              href="https://github.com/BozkirAI/pdf"
              target="_blank"
              rel="noopener noreferrer"
              class="underline-offset-4 hover:underline"
              style={{ color: "var(--ink-secondary)" }}
            >
              GitHub
            </a>
            <a
              href="https://mtal.bozkiredu.org"
              target="_blank"
              rel="noopener noreferrer"
              class="underline-offset-4 hover:underline"
              style={{ color: "var(--ink-secondary)" }}
            >
              mtal.bozkiredu.org
            </a>
            <a
              href="https://bozkiredu.org"
              target="_blank"
              rel="noopener noreferrer"
              class="underline-offset-4 hover:underline"
              style={{ color: "var(--ink-secondary)" }}
            >
              bozkiredu.org
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
