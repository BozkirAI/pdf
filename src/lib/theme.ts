import { useCallback, useEffect, useState } from "preact/hooks";
import type { ResolvedTheme, ThemePresetId } from "../types/pdf";

export interface ThemeMeta {
  id: ThemePresetId;
  name: string;
  mode: ResolvedTheme;
  themeColor: string;
  swatches: [string, string, string];
}

export const THEME_PRESETS: ThemeMeta[] = [
  {
    id: "bw-light",
    name: "Beyaz / Siyah",
    mode: "light",
    themeColor: "#ffffff",
    swatches: ["#ffffff", "#f5f5f5", "#000000"],
  },
  {
    id: "bw-dark",
    name: "Siyah / Beyaz",
    mode: "dark",
    themeColor: "#000000",
    swatches: ["#000000", "#141414", "#ffffff"],
  },
  {
    id: "paper",
    name: "Sıcak Kâğıt",
    mode: "light",
    themeColor: "#f7f4ec",
    swatches: ["#f7f4ec", "#ede8dc", "#171411"],
  },
  {
    id: "midnight",
    name: "Gece Mürekkebi",
    mode: "dark",
    themeColor: "#0b0f17",
    swatches: ["#0b0f17", "#141b29", "#e8eef7"],
  },
  {
    id: "slate",
    name: "Grafit Stüdyo",
    mode: "light",
    themeColor: "#f2f5f8",
    swatches: ["#f2f5f8", "#e6ecf2", "#1c2b3c"],
  },
];

const PRESET_KEY = "bozkiredu-theme-preset";
const LOW_RAM_KEY = "bozkiredu-pdf-low-ram";

function getSystemMode(): ResolvedTheme {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

export function getThemeMeta(id: ThemePresetId): ThemeMeta {
  return THEME_PRESETS.find((t) => t.id === id) ?? THEME_PRESETS[0];
}

export function getInitialThemePreset(): ThemePresetId {
  try {
    const saved = localStorage.getItem(PRESET_KEY) as ThemePresetId | null;
    if (saved && THEME_PRESETS.some((t) => t.id === saved)) return saved;
  } catch {
    // ignore
  }
  return getSystemMode() === "dark" ? "bw-dark" : "bw-light";
}

export function getInitialLowRam(): boolean {
  try {
    return localStorage.getItem(LOW_RAM_KEY) === "1";
  } catch {
    return false;
  }
}

function applyPresetToDom(presetId: ThemePresetId) {
  const meta = getThemeMeta(presetId);
  const root = document.documentElement;
  root.dataset.theme = meta.mode;
  root.dataset.preset = meta.id;

  const schemeMeta = document.querySelector<HTMLMetaElement>(
    'meta[name="color-scheme"]'
  );
  if (schemeMeta) schemeMeta.content = meta.mode;

  let tc = document.getElementById("theme-color-override") as HTMLMetaElement | null;
  if (!tc) {
    tc = document.createElement("meta");
    tc.name = "theme-color";
    tc.id = "theme-color-override";
    document.head.appendChild(tc);
  }
  tc.content = meta.themeColor;
}

export function applyLowRamToDom(enabled: boolean) {
  const root = document.documentElement;
  if (enabled) {
    root.dataset.animations = "off";
    root.dataset.effects = "off";
  } else {
    delete root.dataset.animations;
    delete root.dataset.effects;
  }
}

/**
 * Triggers a circular View Transitions API ripple expanding from click coordinates,
 * gracefully degrading to instant transition-suppressed swap on reduced-motion / Low-RAM / unsupported browsers.
 */
function transitionThemeWave(
  nextPreset: ThemePresetId,
  origin?: { x: number; y: number },
  lowRam?: boolean
) {
  const reduced =
    lowRam ||
    (typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  const doc = document as Document & {
    startViewTransition?: (cb: () => void) => {
      ready: Promise<void>;
    };
  };

  if (reduced || !doc.startViewTransition) {
    document.documentElement.setAttribute("data-theme-switching", "");
    applyPresetToDom(nextPreset);
    void getComputedStyle(document.documentElement).backgroundColor;
    requestAnimationFrame(() => {
      document.documentElement.removeAttribute("data-theme-switching");
    });
    return;
  }

  const x = origin?.x ?? window.innerWidth - 48;
  const y = origin?.y ?? 28;
  const endRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );

  const transition = doc.startViewTransition(() => {
    applyPresetToDom(nextPreset);
  });

  transition.ready
    .then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${endRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 460,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          pseudoElement: "::view-transition-new(root)",
        }
      );
    })
    .catch(() => {
      // ignore if cancelled
    });
}

export function useTheme() {
  const [preset, setPresetState] = useState<ThemePresetId>(() =>
    typeof document === "undefined" ? "bw-light" : getInitialThemePreset()
  );
  const [lowRam, setLowRamState] = useState<boolean>(() =>
    typeof document === "undefined" ? false : getInitialLowRam()
  );

  const meta = getThemeMeta(preset);

  useEffect(() => {
    applyPresetToDom(preset);
  }, [preset]);

  useEffect(() => {
    applyLowRamToDom(lowRam);
  }, [lowRam]);

  const setThemePreset = useCallback(
    (nextId: ThemePresetId, origin?: { x: number; y: number }) => {
      transitionThemeWave(nextId, origin, lowRam);
      try {
        localStorage.setItem(PRESET_KEY, nextId);
      } catch {
        // ignore
      }
      setPresetState(nextId);
    },
    [lowRam]
  );

  const toggleTheme = useCallback(
    (origin?: { x: number; y: number }) => {
      const nextId: ThemePresetId =
        meta.mode === "dark" ? "bw-light" : "bw-dark";
      setThemePreset(nextId, origin);
    },
    [meta.mode, setThemePreset]
  );

  const toggleLowRam = useCallback(() => {
    setLowRamState((prev) => {
      const next = !prev;
      applyLowRamToDom(next);
      try {
        localStorage.setItem(LOW_RAM_KEY, next ? "1" : "0");
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  return {
    themePreset: preset,
    resolvedTheme: meta.mode,
    lowRam,
    setThemePreset,
    toggleTheme,
    toggleLowRam,
  };
}
