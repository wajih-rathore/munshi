import type { HTMLAttributes, ReactNode } from "react";

export type SurfaceKind = "bank" | "verbi" | "guardian" | "console";

/**
 * The root of every screen: switches the semantic colour roles, sizing and color-scheme (docs/DESIGN.md §2.1).
 * `safe` pads the content away from the notch and the gesture bar.
 */
export function Surface({
  kind,
  safe,
  className = "",
  children,
  ...lang
}: Pick<HTMLAttributes<HTMLDivElement>, "lang" | "dir"> & {
  kind: SurfaceKind;
  safe?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const insets = safe
    ? "pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)]"
    : "";
  return (
    <div data-surface={kind} {...lang} className={`bg-canvas text-fg ${insets} ${className}`}>
      {children}
    </div>
  );
}
