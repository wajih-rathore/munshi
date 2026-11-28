import type { BrowserContext } from "@playwright/test";

/** English lines play from POST /api/tts (server audio). Answering 501 sends every line to the device voice, which the specs stub or leave silent. */
export const deviceVoiceOnly = (context: BrowserContext) => context.route("**/api/tts", (route) => route.fulfill({ status: 501 }));
