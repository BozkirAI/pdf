import type { JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import type { ResolvedTheme, ThemePresetId, WorkbenchTool } from "../types/pdf";
import { LANDING_STRINGS, type Locale } from "../lib/i18n";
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
  locale: Locale;
  themePreset: ThemePresetId;
  resolvedTheme: ResolvedTheme;
  lowRam: boolean;
  isOnline: boolean;
  isLoadingSample: boolean;
  onToggleLocale: () => void;
  onToggleTheme: (origin?: { x: number; y: number }) => void;
  onSelectPreset: (id: ThemePresetId, origin?: { x: number; y: number }) => void;
  onToggleLowRam: () => void;
  onOpenFiles: (files: File[], initialTool?: WorkbenchTool) => void;
  onOpenSample: (initialTool?: WorkbenchTool) => void;
  onOpenToolDirectly: (tool: WorkbenchTool) => void;
}

const TOOL_ICONS: Record<
  WorkbenchTool,
  (p: { size?: number; class?: string }) => JSX.Element
> = {
  organize: IconLayers,
  annotate: IconPenTool,
  redact: IconShieldAlert,
  polish: IconStamp,
  print: IconPrinter,
  convert: IconImage,
};

export function LandingHub({
  locale,
  themePreset,
  resolvedTheme,
  lowRam,
  isOnline,
  isLoadingSample,
  onToggleLocale,
  onToggleTheme,
  onSelectPreset,
  onToggleLowRam,
  onOpenFiles,
  onOpenSample,
  onOpenToolDirectly,
}: LandingHubProps): JSX.Element {
  const t = LANDING_STRINGS[locale];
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
        {t.skipToContent}
      </a>

      {/* Editorial Sticky Header */}
      <header
        class="glass-header sticky top-0 z-30 border-b"
        style={{ borderColor: "var(--border-hairline)" }}
      >
        <div class="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:gap-3 sm:px-6">
          <div class="flex items-center gap-3">
            <BrandWordmark
              resolvedTheme={resolvedTheme}
              badgeText={t.studioBadge}
            />
            <span
              class="hidden items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium lg:inline-flex"
              style={{
                borderColor: "var(--border-hairline)",
                backgroundColor: "var(--surface-subtle)",
                color: "var(--ink-secondary)",
              }}
              title={t.privacyTitle}
            >
              <IconLock size={13} />
              <span>{t.privacyPill}</span>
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
                <span>{t.offline}</span>
              </span>
            )}
          </div>

          <div class="flex items-center gap-1.5 sm:gap-2">
            {/* TR / EN Language Switcher */}
            <button
              type="button"
              onClick={onToggleLocale}
              aria-label={t.langToggleAria}
              title={t.langToggleAria}
              class="pressable btn-subtle font-mono-code inline-flex h-9 items-center gap-1 px-2.5 text-xs font-bold tracking-tight"
            >
              <span style={{ opacity: locale === "tr" ? 1 : 0.45 }}>TR</span>
              <span style={{ opacity: 0.35 }}>/</span>
              <span style={{ opacity: locale === "en" ? 1 : 0.45 }}>EN</span>
            </button>

            <button
              type="button"
              onClick={onToggleLowRam}
              aria-pressed={lowRam}
              class="pressable btn-subtle inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold"
              title={t.lowRamTitle}
            >
              <IconZap size={14} />
              <span class="hidden sm:inline">
                {lowRam ? t.lowRamOn : t.lowRamOff}
              </span>
            </button>

            {/* Theme Preset Picker */}
            <div class="relative">
              <button
                type="button"
                onClick={() => setPresetMenuOpen((v) => !v)}
                aria-expanded={presetMenuOpen}
                aria-haspopup="menu"
                aria-label={t.paletteAria}
                class="pressable btn-subtle hidden items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold sm:inline-flex"
              >
                <span class="flex items-center gap-0.5" aria-hidden="true">
                  {THEME_PRESETS.find((p) => p.id === themePreset)?.swatches.map(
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
                <span>{t.paletteLabel}</span>
              </button>

              {presetMenuOpen && (
                <div
                  role="menu"
                  class="panel-frame absolute end-0 top-11 z-40 w-52 p-1.5"
                >
                  {THEME_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      role="menuitemradio"
                      aria-checked={themePreset === p.id}
                      onClick={(e) => {
                        setPresetMenuOpen(false);
                        onSelectPreset(p.id, { x: e.clientX, y: e.clientY });
                      }}
                      class="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-xs font-medium transition-colors"
                      style={{
                        backgroundColor:
                          themePreset === p.id
                            ? "var(--surface-elevated)"
                            : "transparent",
                      }}
                    >
                      <span>{t.themeNames[p.id]}</span>
                      <span class="flex items-center gap-1" aria-hidden="true">
                        {p.swatches.map((s, idx) => (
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
              onClick={(e) => onToggleTheme({ x: e.clientX, y: e.clientY })}
              aria-label={
                resolvedTheme === "dark" ? t.themeToLight : t.themeToDark
              }
              class="pressable btn-subtle inline-flex h-9 w-9 items-center justify-center"
              title={t.themeToggleTitle}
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

      <main
        id="main-content"
        class="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:py-14"
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".pdf,application/pdf,image/png,image/jpeg,image/webp"
          class="hidden"
          onChange={handleFileChange}
          aria-label={t.fileInputAria}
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
                {t.heroEyebrow}
              </span>
            </div>

            <h1 class="text-3xl leading-[1.08] tracking-tight sm:text-5xl">
              <span class="brand-light">{t.heroLead}</span>
              <span class="brand-emphasis pe-1.5">{t.heroEmphasis}</span>{" "}
              <span class="brand-light">{t.heroTail}</span>
            </h1>

            <p
              class="max-w-xl text-sm leading-relaxed sm:text-base"
              style={{ color: "var(--ink-secondary)" }}
            >
              {t.heroBodyBefore}
              <strong style={{ color: "var(--ink-primary)" }}>
                {t.heroBodyStrong}
              </strong>
              {t.heroBodyAfter}
            </p>

            <div class="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => triggerPicker("organize")}
                class="pressable btn-ink inline-flex items-center gap-2 px-5 py-3 text-sm font-bold"
              >
                <IconUpload size={16} />
                <span>{t.btnPickFiles}</span>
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
                <span>{isLoadingSample ? t.btnSampleLoading : t.btnSample}</span>
              </button>
            </div>

            <div
              class="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs"
              style={{ color: "var(--ink-muted)" }}
            >
              <span class="font-mono-code">CSP connect-src 'self'</span>
              <span>·</span>
              <span>{t.metaWorker}</span>
              <span>·</span>
              <span>{t.metaLicense}</span>
            </div>
          </div>

          {/* Right: Magnetic Breathing Dropzone */}
          <div class="lg:col-span-6">
            <div
              role="region"
              aria-label={t.dropzoneRegionAria}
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
                  {isDragging ? t.dropzoneDraggingTitle : t.dropzoneIdleTitle}
                </h2>
                <p
                  class="mt-1.5 max-w-sm text-xs leading-relaxed sm:text-sm"
                  style={{ color: "var(--ink-secondary)" }}
                >
                  {t.dropzoneSubtitle}
                </p>

                <div class="mt-5 flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => triggerPicker("organize")}
                    class="pressable btn-ink px-4 py-2 text-xs font-bold"
                  >
                    {t.btnBrowse}
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenToolDirectly("print")}
                    class="pressable btn-subtle px-3.5 py-2 text-xs font-semibold"
                  >
                    {t.btnOpenIdCard}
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
                    <div
                      class="font-mono-code font-bold"
                      style={{ color: "var(--ink-primary)" }}
                    >
                      {t.statZeroVal}
                    </div>
                    <div>{t.statZeroLabel}</div>
                  </div>
                  <div>
                    <div
                      class="font-mono-code font-bold"
                      style={{ color: "var(--ink-primary)" }}
                    >
                      {t.statLazyVal}
                    </div>
                    <div>{t.statLazyLabel}</div>
                  </div>
                  <div>
                    <div
                      class="font-mono-code font-bold"
                      style={{ color: "var(--ink-primary)" }}
                    >
                      IndexedDB
                    </div>
                    <div>{t.statIdbLabel}</div>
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
              <h2
                id="tools-heading"
                class="text-xl font-bold tracking-tight sm:text-2xl"
              >
                {t.toolsHeading}
              </h2>
              <p class="mt-1 text-sm" style={{ color: "var(--ink-secondary)" }}>
                {t.toolsSubtitle}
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
              {t.toolsBadge}
            </span>
          </div>

          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {t.toolCards.map((card) => {
              const Icon = TOOL_ICONS[card.id];
              const isSignature =
                card.id === "redact" || card.id === "print";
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
                          borderColor: isSignature
                            ? "var(--border-strong)"
                            : "var(--border-hairline)",
                          backgroundColor: isSignature
                            ? "var(--inv-bg)"
                            : "var(--surface-subtle)",
                          color: isSignature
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

                  <div
                    class="mt-5 flex items-center gap-2 border-t pt-3.5"
                    style={{ borderColor: "var(--border-hairline)" }}
                  >
                    {card.directNoFile ? (
                      <button
                        type="button"
                        onClick={() => onOpenToolDirectly(card.id)}
                        class="pressable btn-ink flex-1 px-3 py-2 text-xs font-bold"
                      >
                        {t.btnOpenTool}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => triggerPicker(card.id)}
                        class="pressable btn-ink flex-1 px-3 py-2 text-xs font-bold"
                      >
                        {t.btnStartWithFile}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onOpenSample(card.id)}
                      disabled={isLoadingSample}
                      class="pressable btn-subtle px-3 py-2 text-xs font-semibold"
                    >
                      {t.btnSampleShort}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Privacy & Architecture Strip */}
        <section
          aria-label={t.privacySectionAria}
          class="panel-frame mt-14 grid grid-cols-1 gap-6 p-6 sm:grid-cols-3"
        >
          <div>
            <h3 class="text-sm font-bold">{t.pillar1Title}</h3>
            <p
              class="mt-1 text-xs leading-relaxed"
              style={{ color: "var(--ink-secondary)" }}
            >
              {t.pillar1Before}
              <code class="font-mono-code">connect-src 'self'</code>
              {t.pillar1After}
            </p>
          </div>
          <div>
            <h3 class="text-sm font-bold">{t.pillar2Title}</h3>
            <p
              class="mt-1 text-xs leading-relaxed"
              style={{ color: "var(--ink-secondary)" }}
            >
              {t.pillar2Body}
            </p>
          </div>
          <div>
            <h3 class="text-sm font-bold">{t.pillar3Title}</h3>
            <p
              class="mt-1 text-xs leading-relaxed"
              style={{ color: "var(--ink-secondary)" }}
            >
              {t.pillar3Body}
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
              {t.footerBrand}
            </strong>{" "}
            {t.footerMeta}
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
