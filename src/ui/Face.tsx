import Image from "next/image";

const TONES = ["bg-face-0", "bg-face-1", "bg-face-2", "bg-face-3", "bg-face-4", "bg-face-5"] as const;
export type FaceTone = 0 | 1 | 2 | 3 | 4 | 5;

const SIZE = {
  sm: { box: "size-10 text-[0.9375rem]", px: 40 },
  md: { box: "size-14 text-xl", px: 56 },
  lg: { box: "size-18 text-[1.625rem]", px: 72 },
  xl: { box: "size-24 text-[2.125rem]", px: 96 },
} as const;

/** "Ali Khan" -> "AK", "Hamza" -> "H", "MUHAMMAD BILAL TRADERS" -> "MT". */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "";
  const first = words[0][0];
  return (words.length > 1 ? first + words[words.length - 1][0] : first).toUpperCase();
}

/** Stable tone from the name, so a payee always has the same colour. */
export function faceTone(name: string): FaceTone {
  let h = 0;
  for (const ch of name.trim().toLowerCase()) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return (h % TONES.length) as FaceTone;
}

/**
 * A person: photo, else a deep-toned circle with initials. Circles are always people (docs/DESIGN.md §1).
 * `decorative` hides it from assistive tech (on Verbi the name is spoken, never in the DOM).
 */
export function Face({
  name,
  photo,
  size = "md",
  tone,
  decorative,
}: {
  name: string;
  photo?: string;
  size?: keyof typeof SIZE;
  tone?: FaceTone;
  decorative?: boolean;
}) {
  const { box, px } = SIZE[size];
  const a11y = decorative ? { "aria-hidden": true } : { role: "img", "aria-label": name };
  if (photo) {
    return (
      <span {...a11y} className={`relative block shrink-0 overflow-hidden rounded-full ${box}`}>
        <Image src={photo} alt="" width={px} height={px} unoptimized className="size-full object-cover" />
      </span>
    );
  }
  return (
    <span
      {...a11y}
      className={`grid shrink-0 place-items-center rounded-full font-bold text-white ${TONES[tone ?? faceTone(name)]} ${box}`}
    >
      <span aria-hidden>{initials(name)}</span>
    </span>
  );
}
