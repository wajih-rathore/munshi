// D1 left: her phone as a stranger over her shoulder sees it. A true-size Verbi screen (390x844) scaled into the panel,
// drawn from mirror "screen" events: state words only, never a name or an amount.
import { enConsole as t } from "@/lib/i18n/en-guardian-console";
import { Surface, ThumbprintGlyph } from "@/ui";
import type { Feed, ScreenState } from "./feed";

const PHONE = { w: 390, h: 844, scale: 0.56 }; // fits the panel height on the 1920x1080 stage

// B2's Line per state (docs/DESIGN.md §5): idle is short and breathing, listening is the user's yellow.
const LINE: Partial<Record<ScreenState, string>> = {
  idle: "w-30 bg-rule motion-safe:animate-breathe",
  listening: "w-full bg-signal",
  thinking: "w-30 bg-chalk",
  speaking: "w-full bg-chalk",
  paused: "w-30 bg-heed",
};

function Visual({ state }: { state: ScreenState }) {
  if (state === "camera") return <span className="block aspect-[1/1.414] w-[62%] rounded-lg border-4 border-dashed border-chalk" />;
  if (state === "confirm" || state === "holding" || state === "done" || state === "failed")
    return (
      <ThumbprintGlyph
        progress={state === "confirm" ? 0 : 1}
        fillMs={state === "holding" ? 1500 : undefined}
        tone={state === "done" ? "good" : state === "failed" ? "stop" : "primary"}
      />
    );
  return <span className={`block h-1.5 rounded-full ${LINE[state]}`} />;
}

export function Bystander({ screen }: { screen: Feed["screen"] }) {
  const word = screen.word ?? t.screenWords[screen.state];
  return (
    <div
      role="img"
      aria-label={t.bystanderSr(word)}
      className="m-auto shrink-0 overflow-hidden rounded-phone border-2 border-stage-rule"
      style={{ width: PHONE.w * PHONE.scale + 4, height: PHONE.h * PHONE.scale + 4 }}
    >
      <div aria-hidden className="origin-top-left" style={{ width: PHONE.w, height: PHONE.h, transform: `scale(${PHONE.scale})` }}>
        {/* No status strip: its 28 px text would be under the stage's 22 px floor once scaled. */}
        <Surface kind="verbi" className="flex size-full flex-col px-6 py-10">
          <div className="flex flex-1 flex-col items-center justify-center gap-10">
            <Visual state={screen.state} />
            <p className={`text-center text-v-md text-balance ${screen.state === "idle" ? "text-chalk-dim" : ""}`}>{word}</p>
          </div>
        </Surface>
      </div>
    </div>
  );
}
