"use client";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { APP_NAME } from "@/config/app";
import { langProps } from "@/lib/i18n/live";
import { Surface } from "@/ui";
import { getSelfVoicing, speak, subscribeSelfVoicing } from "@/verbi/audio/tts";
import { arrival } from "./arrival";
import { VerbiScreen, type VerbiScreenProps } from "./VerbiScreen";

/**
 * Full-screen Verbi: renders the current view on the near-black surface. When the screen changes it moves
 * focus to the new heading, sets document.title, and speaks the arrival line (self-voicing users only;
 * TalkBack reads the focused heading). Pass `announce={false}` if the engine speaks arrivals itself.
 */
export function VerbiShell({ announce = true, ...props }: VerbiScreenProps & { announce?: boolean }) {
  const main = useRef<HTMLElement>(null);
  const selfVoicing = useSyncExternalStore(subscribeSelfVoicing, getSelfVoicing, () => true);
  const { key, title, say } = arrival(props.view, props.ctx);

  useEffect(() => {
    document.title = title === APP_NAME ? APP_NAME : `${title} · ${APP_NAME}`;
    const target = main.current?.querySelector("h1") ?? main.current;
    target?.setAttribute("tabindex", "-1");
    target?.focus({ preventScroll: true });
    if (announce && selfVoicing && say) say.split("\n").forEach((line) => void speak(line)); // a line per language
  }, [key, title, say, announce, selfVoicing]);

  return (
    // Fixed to the viewport; a screen that outgrows it (large text) scrolls inside main.
    <Surface kind="verbi" safe {...langProps()} className="flex h-[calc(100dvh-var(--dev-bar,0px))] flex-col">
      <main ref={main} className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain outline-none">
        <VerbiScreen {...props} />
      </main>
    </Surface>
  );
}
