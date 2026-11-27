import type { ElementType, ReactNode } from "react";

/**
 * A container, used sparingly: never nested, never a grid of identical cards (docs/DESIGN.md §4).
 * plain = raised surface (shadow on the bank only); alert = the guardian's warm alert card.
 */
export function Card({
  tone = "plain",
  as: Tag = "div",
  className = "",
  children,
}: {
  tone?: "plain" | "alert";
  as?: ElementType;
  className?: string;
  children: ReactNode;
}) {
  const look = tone === "alert" ? "bg-alert-wash text-ink p-6" : "bg-raised shadow-(--card-shadow) p-5";
  return <Tag className={`rounded-card ${look} ${className}`}>{children}</Tag>;
}
