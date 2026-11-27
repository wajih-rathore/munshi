// The drop-in module's public API. A host bank embeds Verbi with: <Verbi bankClient={{ baseUrl: "/api" }} />
export { Verbi } from "./Verbi";
export type { BankClient, VerbiProps } from "./Verbi";
// Screens, driven by the dialogue engine: <VerbiShell view={...} ctx={...} onAction={...} />
export { VerbiShell } from "./screens/VerbiShell";
export { VerbiScreen } from "./screens/VerbiScreen";
export { arrival } from "./screens/arrival";
export type * from "./screens/view";
