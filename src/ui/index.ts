// Shared UI for the bank, Verbi, guardian and console surfaces. Spec: docs/DESIGN.md §4. Gallery: /dev/ui.
export { ACTIONS, type ActionKey } from "./actions";
export { Amount } from "./Amount";
export { Button, type ButtonVariant } from "./Button";
export { Card } from "./Card";
export { CashCounter } from "./CashCounter";
export { Face } from "./Face";
export { IconLabel } from "./IconLabel";
export { ListRow } from "./ListRow";
export { BankMark, VerbiMark } from "./Mark";
export { DENOMINATIONS, NoteChip } from "./NoteChip";
export { SpeakOnTouch } from "./SpeakOnTouch";
export { StatusStrip } from "./StatusStrip";
export { Surface, type SurfaceKind } from "./Surface";
export { ThumbprintGlyph } from "./ThumbprintGlyph";
export { ThumbprintHold } from "./ThumbprintHold";
export { announceLabel, useSpeakOnTouch } from "./useSpeakOnTouch";
