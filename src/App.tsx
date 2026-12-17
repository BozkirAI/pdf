import type { JSX } from "preact";
import { useCallback, useEffect, useState } from "preact/hooks";
import type { WorkbenchTool } from "./types/pdf";
import type { WorkbenchInitData } from "./components/Workbench";
import { LANDING_STRINGS, useLocale } from "./lib/i18n";
import { useTheme } from "./lib/theme";
import { LandingHub } from "./components/LandingHub";

type WorkbenchComponent = typeof import("./components/Workbench").default;

export function App(): JSX.Element {
  const { locale, toggleLocale } = useLocale();
  const t = LANDING_STRINGS[locale];

  const {
    themePreset,
    resolvedTheme,
    lowRam,
    setThemePreset,
    toggleTheme,
    toggleLowRam,
  } = useTheme();

  const [isOnline, setIsOnline] = useState(
    typeof navigator === "undefined" ? true : navigator.onLine
  );
  const [isLoading, setIsLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [WorkbenchView, setWorkbenchView] = useState<WorkbenchComponent | null>(null);
  const [workbenchInit, setWorkbenchInit] = useState<WorkbenchInitData | null>(null);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  // Dismiss zero-flash ink boot curtain smoothly once app mounts
  useEffect(() => {
    const curtain = document.getElementById("bozkiredu-boot-curtain");
    if (!curtain) return;
    const delay = lowRam ? 0 : 280;
    const t1 = setTimeout(() => {
      curtain.classList.add("boot-done");
      setTimeout(() => curtain.remove(), lowRam ? 10 : 420);
    }, delay);
    return () => clearTimeout(t1);
  }, [lowRam]);

  const loadWorkbenchModule = useCallback(async () => {
    if (WorkbenchView) return WorkbenchView;
    const mod = await import("./components/Workbench");
    setWorkbenchView(() => mod.default);
    return mod.default;
  }, [WorkbenchView]);

  const handleOpenFiles = useCallback(
    async (files: File[], initialTool: WorkbenchTool = "organize") => {
      if (files.length === 0) return;
      setIsLoading(true);
      setErrorBanner(null);
      try {
        const [_, engine, imgTools] = await Promise.all([
          loadWorkbenchModule(),
          import("./lib/pdfEngine"),
          import("./lib/imageTools"),
        ]);

        const sources = [];
        const pages = [];

        for (const file of files) {
          if (
            file.type === "application/pdf" ||
            file.name.toLowerCase().endsWith(".pdf")
          ) {
            const bytes = new Uint8Array(await file.arrayBuffer());
            const loaded = await engine.loadPdfSource(bytes, file.name);
            sources.push(loaded.source);
            pages.push(...loaded.pages);
          } else if (file.type.startsWith("image/")) {
            const processed = await imgTools.processImageFile(file, {
              enhanceContrast: false,
            });
            const pdfBytes = await engine.buildImagesToA4Pdf([processed], 10);
            const loaded = await engine.loadPdfSource(pdfBytes, file.name);
            sources.push(loaded.source);
            pages.push(...loaded.pages);
          }
        }

        if (pages.length === 0) {
          setErrorBanner(t.errUnsupportedFile);
          return;
        }

        setWorkbenchInit({
          initialTool,
          initialSources: sources,
          initialPages: pages,
          documentName:
            files.length === 1 ? files[0].name : `${files[0].name} (+${files.length - 1})`,
        });
      } catch (err) {
        setErrorBanner(
          err instanceof Error
            ? `${t.errOpenFilePrefix} ${err.message}`
            : t.errUnexpected
        );
      } finally {
        setIsLoading(false);
      }
    },
    [loadWorkbenchModule, t]
  );

  const handleOpenSample = useCallback(
    async (initialTool: WorkbenchTool = "organize") => {
      setIsLoading(true);
      setErrorBanner(null);
      try {
        const [_, sampleMod, engine] = await Promise.all([
          loadWorkbenchModule(),
          import("./lib/samplePdf"),
          import("./lib/pdfEngine"),
        ]);

        const sampleBytes = await sampleMod.generateTurkishSamplePdf(locale);
        const loaded = await engine.loadPdfSource(sampleBytes, t.sampleFileName);

        setWorkbenchInit({
          initialTool,
          initialSources: [loaded.source],
          initialPages: loaded.pages,
          documentName: t.sampleFileName,
        });
      } catch (err) {
        setErrorBanner(
          err instanceof Error
            ? `${t.errSamplePrefix} ${err.message}`
            : t.errSampleUnexpected
        );
      } finally {
        setIsLoading(false);
      }
    },
    [loadWorkbenchModule, locale, t]
  );

  const handleOpenToolDirectly = useCallback(
    async (tool: WorkbenchTool) => {
      setIsLoading(true);
      setErrorBanner(null);
      try {
        await loadWorkbenchModule();
        setWorkbenchInit({
          initialTool: tool,
          initialSources: [],
          initialPages: [],
          documentName: tool === "print" ? t.docNamePrint : t.docNameNew,
        });
      } finally {
        setIsLoading(false);
      }
    },
    [loadWorkbenchModule, t]
  );

  if (WorkbenchView && workbenchInit) {
    return (
      <WorkbenchView
        initData={workbenchInit}
        locale={locale}
        resolvedTheme={resolvedTheme}
        lowRam={lowRam}
        onToggleLocale={toggleLocale}
        onToggleTheme={toggleTheme}
        onToggleLowRam={toggleLowRam}
        onBackHome={() => setWorkbenchInit(null)}
      />
    );
  }

  return (
    <>
      {errorBanner && (
        <div
          role="alert"
          class="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-lg border px-4 py-2.5 text-xs font-semibold shadow-lg"
          style={{
            backgroundColor: "var(--danger-bg)",
            color: "var(--danger-ink)",
            borderColor: "var(--danger-border)",
          }}
        >
          {errorBanner}
        </div>
      )}
      <LandingHub
        locale={locale}
        themePreset={themePreset}
        resolvedTheme={resolvedTheme}
        lowRam={lowRam}
        isOnline={isOnline}
        isLoadingSample={isLoading}
        onToggleLocale={toggleLocale}
        onToggleTheme={toggleTheme}
        onSelectPreset={setThemePreset}
        onToggleLowRam={toggleLowRam}
        onOpenFiles={handleOpenFiles}
        onOpenSample={handleOpenSample}
        onOpenToolDirectly={handleOpenToolDirectly}
      />
    </>
  );
}
