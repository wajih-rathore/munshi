import { Ear, Eye, EyeOff, Headphones, Lock, Smartphone, Vibrate, Volume2 } from "lucide-react";
import { en } from "@/lib/i18n/en";
import { Face } from "./Face";

const PRIVACY_ICON = { private: EyeOff, quiet: Ear, open: Eye } as const;
const AUDIO_ICON = { earphones: Headphones, phone: Smartphone, speaker: Volume2, vibration: Vibrate } as const;

/**
 * Verbi's dim status strip: privacy mode, where the sound goes, who is watching, frozen
 * (docs/DESIGN.md §5 B2). Visible words are for helpers and low vision; one sr-only sentence for screen readers.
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
  const a = en.status.audio[audio];
  return (
    <header className="flex flex-col gap-3 px-6 pt-4 text-v-sm text-fg-2 [&_svg]:size-7 [&_svg]:shrink-0">
      <p className="sr-only">{en.status.summary(p, a, guardian?.name, frozen)}</p>
      <div aria-hidden className="flex flex-wrap items-center gap-x-6 gap-y-2">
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
              {a}
            </span>
          </>
        )}
      </div>
      {guardian && (
        <div aria-hidden className="flex items-center gap-3">
          <Face name={guardian.name} photo={guardian.photo} size="sm" decorative />
          {en.status.guardianOn(guardian.name)}
        </div>
      )}
    </header>
  );
}
