import { FinishReason, GoogleGenAI } from "@google/genai";
import { buildUserContent, DEFAULT_REPLY, SYSTEM_PROMPT } from "./prompt";

const MODEL = "gemini-3.5-flash";
const TIMEOUT_MS = 7_000;
const LINE_TEXT_LIMIT = 5_000;

/** คืนข้อความที่จะตอบ หรือ null ถ้าไม่ต้องตอบ */
export async function askGemini(question: string, faqCsv: string): Promise<string | null> {
  const t0 = Date.now();
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
    const res = await ai.models.generateContent({
      model: MODEL,
      contents: buildUserContent(faqCsv, question),
      config: {
        systemInstruction: SYSTEM_PROMPT,
        temperature: 1.0,
        maxOutputTokens: 1024,
        abortSignal: AbortSignal.timeout(TIMEOUT_MS),
      },
    });

    const finishReason = res.candidates?.[0]?.finishReason;
    const tokens = {
      thoughtsTokenCount: res.usageMetadata?.thoughtsTokenCount,
      candidatesTokenCount: res.usageMetadata?.candidatesTokenCount,
    };
    console.log(JSON.stringify({ tag: "gemini", finishReason, ...tokens, ms: Date.now() - t0 }));

    if (finishReason === FinishReason.MAX_TOKENS) {
      console.warn(JSON.stringify({ tag: "gemini", warn: "max_tokens", ...tokens }));
      return DEFAULT_REPLY;
    }

    const text = res.text?.trim();
    if (!text || finishReason !== FinishReason.STOP) {
      console.warn(JSON.stringify({ tag: "gemini", warn: "empty_or_blocked", finishReason }));
      return DEFAULT_REPLY;
    }
    if (text === "[NO_REPLY]") {
      console.info(JSON.stringify({ tag: "gemini", info: "no_reply" }));
      return null;
    }

    const clean = text.replace(/\*\*|#|`/g, "").trim();
    // ตัดตาม code point เพื่อไม่ให้ emoji ขาดครึ่ง
    const reply =
      clean.length > LINE_TEXT_LIMIT
        ? Array.from(clean.slice(0, LINE_TEXT_LIMIT)).slice(0, -1).join("")
        : clean;
    return reply || DEFAULT_REPLY;
  } catch (error) {
    const e = error as { name?: string; status?: number };
    console.error(
      JSON.stringify({ tag: "gemini", error: e.name, status: e.status, ms: Date.now() - t0 }),
    );
    return DEFAULT_REPLY;
  }
}
