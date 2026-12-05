// จำรุ่นที่ลูกค้าถามล่าสุด เพื่อตอบคำถามต่อเนื่อง เช่น "ราคาเท่าไหร่คะ"
// เก็บในหน่วยความจำของเซิร์ฟเวอร์เท่านั้น บน Vercel อาจหายได้เมื่อ instance ถูกปิดหรือสลับ
import { tokenize } from "./search";

const TTL_MS = 10 * 60_000;
const MAX_CHATS = 500;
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

export function remember(chat: string, text: string): void {
  lastModel.delete(chat);
  lastModel.set(chat, { text, at: Date.now() });
  if (lastModel.size > MAX_CHATS) lastModel.delete(lastModel.keys().next().value!);
}

export function recall(chat: string): string | undefined {
  const entry = lastModel.get(chat);
  return entry && Date.now() - entry.at < TTL_MS ? entry.text : undefined;
}
