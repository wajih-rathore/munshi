// The thumbprint (angootha): a signature people who can't sign already use (docs/08 principle 9).

const CX = 60;
// Each ridge: [radius x, radius y, centre-y, gaps as [centre°, width°]] (0° = right, 90° = bottom).
const RIDGES: [number, number, number, [number, number][]][] = [
  [7, 9, 82, [[95, 80]]],
  [14.6, 18.3, 80.5, [[140, 50]]],
  [22.2, 27.6, 79, [[60, 44], [250, 16]]],
  [29.8, 36.9, 77.5, [[115, 40]]],
  [37.4, 46.2, 76, [[75, 34], [290, 18]]],
  [45, 55.5, 74.5, [[130, 32]]],
  [52.6, 64.8, 73, [[95, 28], [230, 14]]],
];

const rad = (deg: number) => (deg * Math.PI) / 180;

function ridgePath([rx, ry, cy, gaps]: (typeof RIDGES)[number]): string {
  const cuts = gaps.map(([c, w]) => [c - w / 2, c + w / 2]).sort((a, b) => a[0] - b[0]);
  const point = (deg: number) => `${(CX + rx * Math.cos(rad(deg))).toFixed(2)} ${(cy + ry * Math.sin(rad(deg))).toFixed(2)}`;
  // Arcs run from the end of each gap to the start of the next one (wrapping round).
  return cuts
    .map(([, end], i) => {
      const next = i + 1 < cuts.length ? cuts[i + 1][0] : cuts[0][0] + 360;
      return `M${point(end)}A${rx} ${ry} 0 ${next - end > 180 ? 1 : 0} 1 ${point(next)}`;
    })
    .join("");
}

const D = RIDGES.map(ridgePath).join("");
// Cropped to the ridges (y 6–140) so the box holds no empty band: same print, 20 px less height at 200 px wide.
const VIEW = "0 4 120 138";

const TONE = { primary: "text-primary", good: "text-good", stop: "text-stop" } as const;

/**
 * Presentational thumbprint: a `line` track with a `tone` fill rising from the bottom.
 * `fillMs` animates the rise linearly (the hold); without it, changes drain in 200 ms ease-out.
 * `ready` draws the track in `fg` (17:1 on Munshi), so "you may hold now" differs from dashed `disabled`
 * by brightness as well as shape. Yellow stays for the fill: it is the user's hand.
 */
export function ThumbprintGlyph({
  progress = 0,
  tone = "primary",
  fillMs,
  dashed,
  ready,
  size = "lg",
}: {
  progress?: number;
  tone?: keyof typeof TONE;
  fillMs?: number;
  dashed?: boolean;
  ready?: boolean;
  size?: "md" | "lg";
}) {
  const ridges = (
    <path d={D} fill="none" stroke="currentColor" strokeWidth={4.2} strokeLinecap="round" strokeDasharray={dashed ? "1 8" : undefined} />
  );
  return (
    <span aria-hidden className={`relative block aspect-[20/23] shrink-0 ${size === "lg" ? "w-50" : "w-28"}`}>
      <svg viewBox={VIEW} className={`absolute inset-0 size-full ${ready ? "text-fg" : "text-line"}`}>
        {ridges}
      </svg>
      <svg
        viewBox={VIEW}
        className={`absolute inset-0 size-full ${TONE[tone]}`}
        style={{
          clipPath: `inset(${(1 - Math.min(1, Math.max(0, progress))) * 100}% 0 0 0)`,
          transition: fillMs ? `clip-path ${fillMs}ms linear` : "clip-path var(--dur-release) var(--ease-out)",
        }}
      >
        {ridges}
      </svg>
    </span>
  );
}
