// จำรุ่นที่ลูกค้าถามล่าสุด เพื่อตอบคำถามต่อเนื่อง เช่น "ราคาเท่าไหร่คะ"
// ถ้าตั้งค่า Upstash Redis ไว้จะจำได้แน่นอน ถ้าไม่มีจะจำในหน่วยความจำของเซิร์ฟเวอร์ซึ่งหายได้บน Vercel
import { tokenize } from "./search";

const TTL_MS = 10 * 60_000;
const MAX_CHATS = 500;
const REDIS_TIMEOUT_MS = 1_500;
const COLORS_AND_SPECS = /^(4g|5g|lte|wifi|black|white|blue|pink|green|purple|gold|silver|gray|grey|\d+(\.\d+)?|\d+tb)$/;
// คำที่ใช้ถามต่อโดยไม่ได้เอ่ยชื่อรุ่น (คำยาวต้องมาก่อนคำสั้น)
const FOLLOW_UP_WORDS =
  /สต[๊็]?อ[กค]|สอบถาม|อะไร|ไหน|เท่าไห?ร่|เท่าไร|พร้อมส่ง|รุ่นนี้|ตัวนี้|อันนี้|เครื่อง|ราคา|กี่บาท|เหลือ|ปลีก|หน่อย|บ้าง|ด้วย|แล้ว|อยู่|รุ่น|ความจุ|สี(ดำ|ขาว|ฟ้า|น้ำเงิน|ชมพู|เขียว|ม่วง|ทอง|เงิน|เทา)?|ค่ะ|คะ|ครับ|คับ|จ้า|จ๊ะ|นะ|ล่ะ|หล่ะ|ละ|ส่ง|เรท|ไหม|มั้ย|ป่าว|ของ|มี|กี่|ตัว|ขอ|ถาม|นี้/g;

const lastModel = new Map<string, { text: string; at: number }>();

/** true เมื่อข้อความเป็นคำถามต่อที่ไม่ได้บอกรุ่น */
export function isFollowUp(text: string): boolean {
  if (!tokenize(text).every((t) => COLORS_AND_SPECS.test(t))) return false;
  const thai = text.replace(FOLLOW_UP_WORDS, "").replace(/[^ก-๙]/g, "");
  return thai === "";
}

// เรียก Upstash Redis ผ่าน REST คืน undefined ถ้าไม่ได้ตั้งค่าหรือเรียกไม่สำเร็จ
async function redis(command: (string | number)[]): Promise<{ result: unknown } | undefined> {
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return undefined;

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
      body: JSON.stringify(command),
      cache: "no-store",
      signal: AbortSignal.timeout(REDIS_TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`Redis responded with status ${res.status}`);
    return await res.json();
  } catch (error) {
    console.warn(
      JSON.stringify({ tag: "redis", error: error instanceof Error ? error.message : "unknown" }),
    );
    return undefined;
  }
}

/** เก็บเฉพาะคำที่เป็นชื่อรุ่น/สเปค ไม่เก็บข้อความเต็มของลูกค้า */
export async function remember(chat: string, text: string): Promise<void> {
  const model = tokenize(text).join(" ");
  lastModel.delete(chat);
  lastModel.set(chat, { text: model, at: Date.now() });
  if (lastModel.size > MAX_CHATS) lastModel.delete(lastModel.keys().next().value!);
  await redis(["SET", `model:${chat}`, model, "EX", TTL_MS / 1000]);
}

export async function recall(chat: string): Promise<string | undefined> {
  const stored = await redis(["GET", `model:${chat}`]);
  // Redis ตอบได้ให้เชื่อ Redis เพราะข้อความล่าสุดอาจเข้าอีก instance
  if (stored) return typeof stored.result === "string" ? stored.result : undefined;

  const entry = lastModel.get(chat);
  return entry && Date.now() - entry.at < TTL_MS ? entry.text : undefined;
}
