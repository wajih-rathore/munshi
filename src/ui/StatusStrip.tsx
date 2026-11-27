"use client";
import { Ear, Eye, EyeOff, Headphones, Lock, Smartphone, Vibrate, Volume2 } from "lucide-react";
import { en } from "@/lib/i18n/en";
import { enScreens } from "@/lib/i18n/en-screens";
import { Face } from "./Face";
import { useSpeakOnTouch } from "./useSpeakOnTouch";

const PRIVACY_ICON = { private: EyeOff, quiet: Ear, open: Eye } as const;
const AUDIO_ICON = { earphones: Headphones, phone: Smartphone, speaker: Volume2, vibration: Vibrate } as const;

/**
 * Verbi's quiet status row: privacy mode, where the sound goes, frozen, and the guardian's face
 * (docs/DESIGN.md §5 B2). One word per item so it never competes with the screen; touching it speaks the
 * full sentence, which is also the screen-reader text.
 */
export function StatusStrip({
  privacy,
  audio,
  guardian,
  frozen,
}: {
  privacy: keyof typeof PRIVACY_ICON;
  audio: keyof typeof AUDIO_ICON;
  guardian?: { name: string; photo?: string } | null;
  frozen?: boolean;
}) {
  const PrivacyIcon = PRIVACY_ICON[privacy];
  const AudioIcon = AUDIO_ICON[audio];
  const p = en.status.privacy[privacy];
  const summary = en.status.summary(p, en.status.audio[audio], guardian?.name, frozen);
  const { primed, handlers } = useSpeakOnTouch({ label: summary });
  return (
    <header
      data-primed={primed || undefined}
      className="mx-4 flex min-h-touch items-center gap-5 rounded-control px-2 text-title font-medium text-fg-2 select-none [&_svg]:size-6 [&_svg]:shrink-0 data-primed:outline-(length:--ring) data-primed:outline-offset-(--ring) data-primed:outline-focus data-primed:outline-solid"
      {...handlers}
    >
      <p className="sr-only">{summary}</p>
      <div aria-hidden className="flex flex-1 items-center gap-5">
        {frozen ? (
          <span className="flex items-center gap-2 text-stop">
            <Lock />
            {en.status.frozen}
          </span>
        ) : (
          <>
            <span className="flex items-center gap-2">
              <PrivacyIcon />
              {p}
            </span>
            <span className="flex items-center gap-2">
              <AudioIcon />
              {enScreens.strip.audio[audio]}
            </span>
          </>
        )}
      </div>
      {guardian && <Face name={guardian.name} photo={guardian.photo} size="sm" decorative />}
    </header>
  );
}
