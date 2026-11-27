"use client";
import { useSyncExternalStore } from "react";
import { AudioLines, Ear, Eye, EyeOff, Gauge, Languages, ListCollapse, Smartphone, Speech, UserPlus, type LucideIcon } from "lucide-react";
import { currentLang } from "@/lib/i18n/lang";
import { screens as t, strings } from "@/lib/i18n/live";
import { Face, IconLabel, SpeakOnTouch } from "@/ui";
import { getSelfVoicing, subscribeSelfVoicing } from "@/verbi/audio/tts";
import { PagedScreen, rowClass } from "./Menu";
import type { Detail, OnAction, Privacy, SpeechRate, VerbiContext } from "./view";

const RATES: SpeechRate[] = ["slow", "normal", "fast"];
const DETAILS: Detail[] = ["short", "full"];
const PRIVACY: Privacy[] = ["private", "quiet", "open"];
const PRIVACY_ICON = { private: EyeOff, quiet: Ear, open: Eye } as const; // same icons as the status strip
const after = <T,>(list: readonly T[], v: T) => list[(list.indexOf(v) + 1) % list.length];

/** A setting shows its current value; touch to hear it, touch again to move to the next value. */
function Setting({ name, value, icon, onActivate }: { name: string; value: string; icon: LucideIcon; onActivate: () => void }) {
  return (
    <li>
      <SpeakOnTouch label={t.settings.spoken(name, value)} onActivate={onActivate} className={rowClass}>
        <span className="sr-only">{name}: </span>
        <IconLabel icon={icon} label={value} layout="row" size="lg" />
      </SpeakOnTouch>
    </li>
  );
}

/** B8: speech rate, detail, privacy | guardian, camera tone, language | screen reader, ear mode. Three per view, like the menu. */
export function Settings({
  rate,
  detail,
  cameraTone,
  ear,
  ctx,
  onAction,
  page,
}: {
  rate: SpeechRate;
  detail: Detail;
  cameraTone: boolean;
  ear: boolean;
  ctx: VerbiContext;
  onAction: OnAction;
  page?: number;
}) {
  const screenReader = !useSyncExternalStore(subscribeSelfVoicing, getSelfVoicing, () => true);
  const s = t.settings;
  const g = ctx.guardian;
  const guardianValue = g ? strings.status.guardianOn(g.name) : s.guardian.none;
  const pages = [
    <ul key="speech" className="flex flex-col gap-3">
      <Setting name={s.rate.label} value={s.rate[rate]} icon={Gauge} onActivate={() => onAction({ type: "set_rate", rate: after(RATES, rate) })} />
      <Setting name={s.detail.label} value={s.detail[detail]} icon={ListCollapse} onActivate={() => onAction({ type: "set_detail", detail: after(DETAILS, detail) })} />
      <Setting
        name={s.privacy.label}
        value={strings.status.privacy[ctx.privacy]}
        icon={PRIVACY_ICON[ctx.privacy]}
        onActivate={() => onAction({ type: "set_privacy", privacy: after(PRIVACY, ctx.privacy) })}
      />
    </ul>,
    <ul key="people" className="flex flex-col gap-3">
      <li>
        <SpeakOnTouch label={s.spoken(s.guardian.label, guardianValue)} onActivate={() => onAction({ type: "guardian" })} className={rowClass}>
          <span className="sr-only">{s.guardian.label}: </span>
          {g ? (
            <span className="flex items-center gap-5">
              <Face name={g.name} photo={g.photo} tone={g.tone} size="lg" decorative />
              <span className="font-semibold text-balance text-(length:--control-text)">{guardianValue}</span>
            </span>
          ) : (
            <IconLabel icon={UserPlus} label={guardianValue} layout="row" size="lg" />
          )}
        </SpeakOnTouch>
      </li>
      <Setting
        name={s.cameraTone.label}
        value={cameraTone ? s.cameraTone.on : s.cameraTone.off}
        icon={AudioLines}
        onActivate={() => onAction({ type: "set_camera_tone", on: !cameraTone })}
      />
      <Setting
        name={s.language.label}
        value={s.language.value}
        icon={Languages}
        onActivate={() => onAction({ type: "set_lang", lang: currentLang() === "ur" ? "en" : "ur" })}
      />
    </ul>,
    <ul key="hearing" className="flex flex-col gap-3">
      <Setting
        name={s.screenReader.label}
        value={screenReader ? s.screenReader.on : s.screenReader.off}
        icon={Speech}
        onActivate={() => onAction({ type: "set_screen_reader", on: !screenReader })}
      />
      <Setting name={s.ear.label} value={ear ? s.ear.on : s.ear.off} icon={Smartphone} onActivate={() => onAction({ type: "set_ear", on: !ear })} />
    </ul>,
  ];
  return <PagedScreen title={s.title} ctx={ctx} onAction={onAction} pages={pages} page={page} />;
}
