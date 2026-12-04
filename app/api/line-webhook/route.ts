import { HTTPFetchError, messagingApi, validateSignature, webhook } from "@line/bot-sdk";
import { askGemini } from "../../../lib/gemini";
import { GREETING_ONLY, isGreeting } from "../../../lib/greeting";
import { DEFAULT_REPLY, GREETING_REPLY } from "../../../lib/prompt";
import { getFaqCsv } from "../../../lib/sheet";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 15;

export async function POST(req: Request): Promise<Response> {
  const body = await req.text();
  const secret = process.env.LINE_CHANNEL_SECRET;
  const signature = req.headers.get("x-line-signature");

  if (!secret || !signature || !validateSignature(body, secret, signature)) {
    console.warn(
      JSON.stringify({ tag: "webhook", warn: "invalid_signature", hasSecret: Boolean(secret) }),
    );
    return new Response("Unauthorized", { status: 401 });
  }

  try {
    const events: webhook.Event[] = JSON.parse(body).events ?? [];
    await Promise.allSettled(events.map(handleEvent));
  } catch (error) {
    logError("webhook", error);
  }
  return new Response("OK", { status: 200 });
}

async function handleEvent(event: webhook.Event): Promise<void> {
  if (event.type !== "message") return;
  const { message, replyToken, source } = event as webhook.MessageEvent;
  if (message.type !== "text" || !replyToken) return;

  const { text } = message as webhook.TextMessageContent;
  const userId = source?.userId?.slice(-6);
  const t0 = Date.now();
  console.log(JSON.stringify({ tag: "event", phase: "start", userId, length: text.length }));

  const answer = await decideReply(text);
  if (answer !== null) await reply(replyToken, answer);

  console.log(
    JSON.stringify({
      tag: "event",
      phase: "end",
      userId,
      length: text.length,
      ms: Date.now() - t0,
    }),
  );
}

/** คืนข้อความที่จะตอบ หรือ null ถ้าไม่ต้องตอบ */
async function decideReply(text: string): Promise<string | null> {
  if (GREETING_ONLY) return isGreeting(text) ? GREETING_REPLY : null;

  try {
    return await askGemini(text, await getFaqCsv());
  } catch (error) {
    logError("event", error);
    return DEFAULT_REPLY;
  }
}

// replyToken ใช้ได้ครั้งเดียว จึงไม่ retry
async function reply(replyToken: string, text: string): Promise<void> {
  try {
    const client = new messagingApi.MessagingApiClient({
      channelAccessToken: process.env.LINE_CHANNEL_ACCESS_TOKEN!,
    });
    await client.replyMessage({ replyToken, messages: [{ type: "text", text }] });
  } catch (error) {
    logError("reply", error);
  }
}

function logError(tag: string, error: unknown): void {
  const http = error instanceof HTTPFetchError ? error : undefined;
  console.error(
    JSON.stringify({
      tag,
      // ชื่อคลาสของ SDK ถูก minify ตอน build จึงระบุชื่อเอง
      error: http ? "HTTPFetchError" : error instanceof Error ? error.name : "unknown",
      status: http?.status,
      body: http?.body,
    }),
  );
}
