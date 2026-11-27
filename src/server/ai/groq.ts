// Groq (OpenAI-compatible REST) AiProvider. Models are env-overridable; the key never reaches the client.
// Request shapes per console.groq.com/docs (speech-to-text, tool-use, vision, structured outputs), read 2026-11-27.
// Unverified: Prompt Guard's reply format (docs show only `print(message.content)`); we accept a 0..1 score or a label.
import type { Intent } from "@/lib/contracts";
import type { Lang } from "@/lib/i18n/lang";
import { checkScamRules, looksLikeInstruction, type ScamVerdict } from "@/server/guard/scam-rules";
import { z } from "zod";
import { INTENT_TYPES, toIntent } from "./intent-schema";
import { MockProvider } from "./mock";
import { dataBlock, PROMPTS } from "./prompts";
import type { AiProvider, IntentContext, NoteValue, VisionResult } from "./provider";
import { BillInfoSchema, NoteSchema, UnreadableImageError } from "./vision";

export const GROQ_BASE_URL = "https://api.groq.com/openai/v1";

export const GROQ_MODELS = {
  stt: process.env.GROQ_STT_MODEL ?? "whisper-large-v3-turbo",
  intent: process.env.GROQ_INTENT_MODEL ?? "openai/gpt-oss-20b",
  vision: process.env.GROQ_VISION_MODEL ?? "qwen/qwen3.8-27b",
  guard: process.env.GROQ_GUARD_MODEL ?? "meta-llama/llama-prompt-guard-2-86m",
};

/** set_intent tool: a flat JSON schema mirroring the Intent union (zod re-validates the arguments). */
export const INTENT_TOOL = {
  type: "function",
  function: {
    name: "set_intent",
    description: "Record what the user wants the bank assistant to do. Call exactly once.",
    parameters: {
      type: "object",
      properties: {
        type: { type: "string", enum: INTENT_TYPES },
        payee: { type: "string", description: "send_money/history: the person's name exactly as spoken, in the script spoken" },
        amount: {
          type: "string",
          description: 'send_money: the amount exactly as spoken, e.g. "five thousand", "2.5 lakh", "5000", "paanch hazaar", "پانچ ہزار"',
        },
        count: { type: "integer", description: "history: how many transactions" },
        day: { type: "string", enum: ["today", "yesterday"] },
        mode: { type: "string", enum: ["bill", "note", "qr"], description: "scan: what to point the camera at" },
        text: { type: "string", description: "check_message: the message to check, if the user read it out" },
        reason: { type: "string", description: "unknown: why" },
      },
      required: ["type"],
    },
  },
} as const;

type ChatResponse = {
  choices: { message: { content?: string | null; tool_calls?: { function: { name: string; arguments: string } }[] } }[];
};

const SEVERITY = { ok: 0, suspicious: 1, scam: 2 } as const;
const ScamSchema = z.object({
  verdict: z.enum(["scam", "suspicious", "ok"]),
  reasons: z.array(z.string().max(200)).max(5),
  say: z.string().min(1).max(600),
});

/** Model text -> JSON, tolerating a leading <think> block. */
function json(content: string | null | undefined): unknown {
  try {
    return JSON.parse((content ?? "").replace(/<think>[\s\S]*?<\/think>/, "").trim());
  } catch {
    return undefined;
  }
}

export class GroqProvider implements AiProvider {
  readonly name = "groq" as const;

  constructor(private readonly apiKey: string) {}

  private async post<T>(path: string, body: FormData | object, retry = true): Promise<T> {
    const isForm = body instanceof FormData;
    const res = await fetch(`${GROQ_BASE_URL}${path}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${this.apiKey}`, ...(isForm ? {} : { "Content-Type": "application/json" }) },
      body: isForm ? body : JSON.stringify(body),
      signal: AbortSignal.timeout(20_000),
    });
    // The free plan rate-limits per minute and has brief 5xx blips: wait (Retry-After, capped at 3 s) and try once more.
    if (retry && (res.status === 429 || res.status >= 500)) {
      const wait = Math.min(Number(res.headers.get("retry-after")) || 1, 3);
      await new Promise((r) => setTimeout(r, wait * 1000));
      return this.post<T>(path, body, false);
    }
    if (!res.ok) throw new Error(`Groq ${path} answered ${res.status}`);
    return (await res.json()) as T;
  }

  private chat(body: object) {
    return this.post<ChatResponse>("/chat/completions", body);
  }

  async parseIntent(text: string, context?: IntentContext): Promise<{ intent: Intent }> {
    try {
      const res = await this.chat({
        model: GROQ_MODELS.intent,
        temperature: 0,
        messages: [
          { role: "system", content: PROMPTS.intent },
          { role: "user", content: `Context: ${dataBlock(JSON.stringify(context ?? {}))}\nUser said: ${dataBlock(text)}` },
        ],
        tools: [INTENT_TOOL],
        tool_choice: { type: "function", function: { name: "set_intent" } },
      });
      const call = res.choices[0]?.message.tool_calls?.find((c) => c.function.name === "set_intent");
      return { intent: toIntent(json(call?.function.arguments)) };
    } catch (e) {
      // The deterministic parser keeps the assistant usable if Groq is down.
      console.warn("groq parseIntent failed, using the keyword parser:", (e as Error).message);
      return new MockProvider().parseIntent(text);
    }
  }

  async transcribe(audio: Blob, lang?: Lang): Promise<{ text: string }> {
    const ext = audio.type.split("/")[1]?.split(";")[0] || "webm";
    const form = new FormData();
    form.append("file", audio, `audio.${ext}`);
    form.append("model", GROQ_MODELS.stt);
    form.append("response_format", "json");
    form.append("temperature", "0");
    // Urdu sounds like Hindi, so Whisper is told the language rather than guessing it. English stays auto-detected.
    if (lang === "ur") form.append("language", "ur");
    const res = await this.post<unknown>("/audio/transcriptions", form);
    return { text: z.object({ text: z.string() }).parse(res).text };
  }

  async readImage(imageBase64: string, kind: "bill" | "note"): Promise<VisionResult> {
    const url = imageBase64.startsWith("data:") ? imageBase64 : `data:image/jpeg;base64,${imageBase64}`;
    const res = await this.chat({
      model: GROQ_MODELS.vision,
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [{ role: "user", content: [{ type: "text", text: PROMPTS[kind] }, { type: "image_url", image_url: { url } }] }],
    });
    const content = json(res.choices[0]?.message.content);
    if (kind === "note") {
      const note = NoteSchema.safeParse(content);
      if (note.success) return { note: note.data.note as NoteValue };
    } else {
      const bill = BillInfoSchema.safeParse(content);
      if (bill.success) return bill.data;
    }
    throw new UnreadableImageError(`groq vision: no valid ${kind} in the reply`);
  }

  /** Rules first; the model may raise the verdict and explain it, never lower it. */
  async checkScam(text: string): Promise<ScamVerdict> {
    const rules = checkScamRules(text);
    try {
      const res = await this.chat({
        model: GROQ_MODELS.intent,
        temperature: 0,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: PROMPTS.scam },
          { role: "user", content: `Message: ${dataBlock(text)}` },
        ],
      });
      const model = ScamSchema.safeParse(json(res.choices[0]?.message.content));
      return model.success && SEVERITY[model.data.verdict] >= SEVERITY[rules.verdict] ? model.data : rules;
    } catch (e) {
      console.warn("groq checkScam failed, using rules:", (e as Error).message);
      return rules;
    }
  }

  async isInjection(text: string): Promise<boolean> {
    if (looksLikeInstruction(text)) return true;
    try {
      const res = await this.chat({ model: GROQ_MODELS.guard, messages: [{ role: "user", content: text.slice(0, 2000) }] }); // 512-token context
      const reply = (res.choices[0]?.message.content ?? "").trim();
      const score = Number.parseFloat(reply);
      return Number.isFinite(score) ? score > 0.5 : /malicious|injection|jailbreak/i.test(reply);
    } catch (e) {
      console.warn("groq prompt guard failed, using rules:", (e as Error).message);
      return false;
    }
  }
}
