<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./public/brand/bozkiredu-konplr-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="./public/brand/bozkiredu-konplr-light.png" />
    <img alt="BozkırEdu | KonPLR" src="./public/brand/bozkiredu-konplr-light.png" width="460" />
  </picture>
</p>

<p align="center">
  <strong>Türkçe</strong> · <a href="./README.en.md">English</a>
</p>

<h3 align="center">KonPLR · Ücretsiz, reklamsız ve %100 tarayıcı içi çevrimdışı PDF iş istasyonu</h3>

<p align="center">
  <strong>Canlı Uygulama:</strong> <a href="https://pdf.bozkiredu.org">https://pdf.bozkiredu.org</a> ·
  <strong>Depo:</strong> <a href="https://github.com/BozkirAI/pdf">BozkirAI/pdf</a> ·
  <strong>Geliştirici:</strong> Deniz Çınar Güven (BozkırAI / BozkırEdu)
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Ürün-KonPLR-000000?style=flat-square" alt="Ürün: KonPLR" />
  <img src="https://img.shields.io/badge/Gizlilik-0_Bayt_Sunucu-000000?style=flat-square" alt="0 Bayt Sunucu" />
  <img src="https://img.shields.io/badge/CSP-connect--src_'self'-000000?style=flat-square" alt="CSP connect-src self" />
  <img src="https://img.shields.io/badge/Kabuk_JS-<55_kB_gzip-000000?style=flat-square" alt="Başlangıç Kabuğu 55 kB altı" />
  <img src="https://img.shields.io/badge/PWA-Çevrimdışı_Hazır-000000?style=flat-square" alt="Çevrimdışı PWA" />
  <img src="https://img.shields.io/badge/Dil-TR_%7C_EN-000000?style=flat-square" alt="Türkçe ve İngilizce" />
  <img src="https://img.shields.io/badge/Lisans-MIT-000000?style=flat-square" alt="MIT Lisansı" />
</p>

<p align="center">
  <img src="./docs/assets/demo.gif" alt="KonPLR — BozkırEdu PDF Stüdyosu canlı kullanım önizlemesi" width="840" />
</p>

> **Amaç:** Öğrencilerin, öğretmenlerin ve ofis çalışanlarının sınav kâğıtlarını, ders notlarını, sözleşmelerini ve kimlik fotokopilerini herhangi bir sunucuya yüklemeden doğrudan kendi tarayıcılarında birleştirip düzenleyebilmesini sağlamak.

**KonPLR** (`pdf.bozkiredu.org`), BozkırEdu ekosistemi için **Deniz Çınar Güven** tarafından geliştirilen açık kaynaklı ve çevrimdışı çalışabilen bir PDF iş istasyonudur. Uygulamada üyelik, dosya boyutu sınırı, reklam veya harici sunucu yoktur. Seçtiğin tüm PDF dosyaları, fotoğraflar, el yazısı imzalar ve kurumsal kaşeler yalnızca kendi cihazının belleğinde ve tarayıcı içi `IndexedDB` deposunda kalır.

Uygulama açılışında yalnızca hafif başlangıç kabuğu yüklenir. `pdf-lib` ve yerel worker ile çalışan `pdfjs-dist` motorları bir dosya açtığında ya da uygulama içindeki 4 sayfalık Türkçe örnek belgeyi başlattığında dinamik olarak devreye girer. Cloudflare Pages için hazırlanan `public/_headers` dosyasındaki `connect-src 'self'` kuralı harici ağ isteklerini teknik olarak engeller.

## Araçlar ve özellikler

### Birleştirme, sıralama ve bölme
Birden fazla PDF dosyasını ve PNG, JPG veya WebP görsellerini tek çalışma masasında toplayabilirsin. Sol şeritteki sayfa küçük resimleri sürükle-bırak ile (FLIP geçişiyle) ya da klavye düğmeleriyle sıralanır. Tek, çift veya `1-3, 5` gibi aralık ifadeleriyle sayfa seçebilir, sayfaları 90, 180 veya 270 derece döndürebilir, düz, çizgili ya da kareli boş A4 not sayfaları ekleyebilir ve seçili aralıkları ayrı PDF dosyaları ya da ZIP paketi halinde bölebilirsin.

### İmzala ve üzerine yaz
Türkçe karakter tam uyumlu (`Plus Jakarta Sans` gömülü TTF) metin kutusu, tarih damgası, onay işareti, fosforlu vurgu, dikdörtgen ve ok araçlarıyla sayfa üzerine doğrudan not düşebilirsin. El yazısı imza paneli fare veya dokunmatik ekrandaki çizim hızına göre mürekkep kalınlığını ayarlar. Çizdiğin imzalar ve yüklediğin şeffaf PNG kurumsal kaşeler yalnızca kendi tarayıcındaki `IndexedDB` kasasında şablon olarak saklanır.

### Gerçek kalıcı karartma (True Pixel Redaction)
T.C. kimlik numarası, telefon veya gizli satırların üzerine yalnızca siyah bir dikdörtgen çizmek güvenli değildir, çünkü alttaki metin kopyala-yapıştır ile dışarı sızar. Güvenli Sansür modunda ilgili sayfa 180, 216 veya 300 DPI çözünürlükte görüntü katmanına dönüştürülür, sansür kutuları doğrudan piksellere yakılır ve sayfa metin ağacından tamamen temizlenerek yeniden kurulur.

### Numaralandırma, filigran ve meta veri temizleyici
Alt veya üst bilgiye `Sayfa 1 / 12` biçiminde sayfa numarası ya da `BZK-0001` gibi Bates numaralandırması ekleyebilir, sayfa ortasına yarı saydam çapraz filigran (`ÖRNEKTİR`, `GİZLİ`, `TASLAK` veya özel metin) yerleştirebilirsin. Meta veri temizleyici yazar, yazılım, üretici ve tarih bilgilerini dışa aktarma sırasında tek tıkla sıfırlar.

### Fotokopi tasarrufu (N-Up) ve gerçek boyutlu kimlik A4 dizici
Baskı ve Kimlik modunda iki özel çıktı aracı bulunur:
- 2 veya 4 PDF sayfasını tek bir A4 yaprağına kenar boşluğu ve kesim çizgisi ayarlarıyla dizen Fotokopi Tasarruf (N-Up) aracı.
- T.C. kimlik, öğrenci kartı veya ehliyetin ön ve arka yüz fotoğraflarını gerçek ISO/IEC 7810 ID-1 ölçüsünde (`85,6 × 53,98 mm`) alt alta ya da yan yana hizalayan Resmi Evrak Kimlik Kartı A4 Dizici.

### Görsel ve metin dönüşümleri
Defter veya tahta fotoğraflarını otomatik beyaz zemin ve kontrast iyileştirmesiyle A4 PDF haline getirebilir, mevcut PDF sayfalarını yüksek DPI PNG veya JPG dizisi (ZIP) olarak indirebilir, belge içindeki düz metni kopyalayabilir ya da `.txt` ve `.md` dosyası olarak kaydedebilirsin.

### Temalar, erişilebilirlik ve düşük RAM modu
BozkırEdu editoryal tasarım diliyle uyumlu 5 tema paleti (Beyaz / Siyah, Siyah / Beyaz, Sıcak Kâğıt, Gece Mürekkebi ve Grafit Stüdyo) bulunur. Tema geçişi tıklanan noktadan yayılan View Transitions API dalgasıyla çalışır. Hareket hassasiyeti (`prefers-reduced-motion`) ve üst çubuktaki tek tıkla açılan Animasyonsuz / Düşük RAM modu okul bilgisayarlarında tüm efektleri ve animasyonları kapatır.

## Kullanılan teknolojiler

Preact 10, TypeScript 5.8, Vite 6, Tailwind CSS v4, dinamik yüklenen `pdf-lib`, `@pdf-lib/fontkit`, yerel worker kullanan `pdfjs-dist`, `fflate`, `@fontsource-variable/plus-jakarta-sans`, `@fontsource-variable/jetbrains-mono` ve tarayıcının yerleşik IndexedDB, View Transitions ve Service Worker API'leri.

## Kurulum ve doğrulama

```bash
# Bağımlılıkları kur
npm install

# Yerel geliştirme sunucusunu başlat
npm run dev

# Tip denetimi
npm run typecheck

# Vitest birim testleri
npm test

# Üretim derlemesi (yerel PDF.js worker kopyalama + TypeScript + Vite)
npm run build

# Başlangıç JS kabuğu < 55 kB gzip bütçe denetimi
npm run check:budget

# Üretim derlemesini yerelde önizle
npm run preview
```

## Proje yapısı

```text
├── docs/assets/              # 960x540 demo.gif kaydı
├── public/
│   ├── brand/                # BozkırEdu ve KonPLR logoları, PWA ikonları ve OG görseli
│   ├── fonts/                # pdf-lib Türkçe karakter desteği için yerel Plus Jakarta Sans TTF
│   ├── _headers              # Cloudflare Pages sıkı CSP (connect-src 'self') ve cache kuralları
│   ├── manifest.webmanifest  # Çevrimdışı PWA manifesti
│   ├── pdf.worker.min.mjs    # Yerel PDF.js worker (derleme sırasında kopyalanır)
│   ├── robots.txt            # Arama motoru yönergeleri
│   ├── sitemap.xml           # Site haritası
│   └── sw.js                 # Aynı kaynaklı çevrimdışı Service Worker
├── scripts/
│   ├── check-budget.mjs      # Başlangıç JS gzip < 55 kB ve lazy chunk doğrulayıcısı
│   ├── copy-assets.mjs       # PDF.js worker'ı public/ dizinine kopyalar
│   └── verify-and-record.mjs # Playwright sıfır hata doğrulaması ve demo.gif kaydı
├── src/
│   ├── components/           # LandingHub, Workbench, ThumbnailRail, PageCanvasStage, InspectorPanel, SignaturePadModal
│   ├── lib/                  # pdfEngine, pdfRenderer, samplePdf, layoutMath, imageTools, signatureDb, fontLoader, theme
│   └── types/                # TypeScript veri sözleşmeleri
└── tests/
    └── pdfStudio.test.ts     # Birleştirme, bölme, döndürme, N-Up, kimlik A4, meta temizleme ve örnek PDF testleri
```

## Gizlilik ve lisans

KonPLR (BozkırEdu PDF Stüdyosu) hiçbir belgeyi, imzayı veya kullanıcı verisini harici bir sunucuya göndermez. Analitik, çerez takibi ve reklam ağı içermez.

Kaynak kodu [MIT Lisansı](./LICENSE) (`Copyright (c) 2026 Deniz Çınar Güven (BozkırAI / BozkırEdu)`) ile dağıtılır.
