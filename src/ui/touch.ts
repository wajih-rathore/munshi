// Touch to hear, hold to do (docs/DESIGN.md §3.1): what a click means. Pure, unit-tested.

export type ClickContext = {
  selfVoicing: boolean; // Verbi speaks its own controls (off for TalkBack users)
  detail: number; // MouseEvent.detail: 0 = keyboard or assistive-tech activation
  fromPointer: boolean; // a pointer sequence started on this control
  wasPrimed: boolean; // this control was already primed when the pointer went down
  heldToActivate: boolean; // the hold already activated it
};

export type ClickOutcome = "activate" | "prime" | "ignore";

export function clickOutcome(c: ClickContext): ClickOutcome {
  if (!c.selfVoicing) return "activate"; // TalkBack already spoke the label: act on the first activation
  if (c.detail === 0 || !c.fromPointer) return "activate"; // keyboard / screen reader
  if (c.heldToActivate) return "ignore";
  return c.wasPrimed ? "activate" : "prime";
}
