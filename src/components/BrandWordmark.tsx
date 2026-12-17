import type { JSX } from "preact";
import type { ResolvedTheme } from "../types/pdf";

interface BrandWordmarkProps {
  resolvedTheme: ResolvedTheme;
  badgeText?: string;
  compact?: boolean;
}

export function BrandWordmark({
  resolvedTheme,
  badgeText = "PDF Stüdyosu",
  compact = false,
}: BrandWordmarkProps): JSX.Element {
  const isDark = resolvedTheme === "dark";
  const bozkirSrc = isDark
    ? "./brand/bozkiredu-white.png"
    : "./brand/bozkiredu-black.png";
  const konplrSrc = isDark
    ? "./brand/konplr-white.png"
    : "./brand/konplr-black.png";

  return (
    <span class="inline-flex items-center gap-2.5 select-none">
      <img
        src={bozkirSrc}
        alt="BozkırEdu"
        class="h-5 w-auto sm:h-6"
        decoding="async"
      />
      <span
        aria-hidden="true"
        class="h-5 w-px shrink-0"
        style={{ backgroundColor: "var(--border-hairline)" }}
      />
      <img
        src={konplrSrc}
        alt="KonPLR"
        class="h-4 w-auto sm:h-[18px]"
        decoding="async"
      />
      {!compact && (
        <span
          class="hidden rounded border px-1.5 py-0.5 text-[11px] font-semibold md:inline-block"
          style={{
            borderColor: "var(--border-hairline)",
            backgroundColor: "var(--surface-subtle)",
            color: "var(--ink-secondary)",
          }}
        >
          {badgeText}
        </span>
      )}
    </span>
  );
}
