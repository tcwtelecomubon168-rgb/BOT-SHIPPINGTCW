// ข้อความที่มีแค่ชื่อรุ่นหรือยี่ห้อ เช่น "A07", "ไอโฟน 17 ค่ะ", "oppo"
import { stripThaiModelWords, tokenize } from "./search";

const BRANDS = new Set([
  "samsung", "galaxy", "oppo", "vivo", "xiaomi", "redmi", "realme", "honor", "infinix",
  "tecno", "zte", "nubia", "nokia", "hmd", "iphone", "ipad", "reno", "fold", "flip",
  // ชื่อซีรีส์ที่ตามด้วยเลขรุ่น
  "smart", "hot", "note", "spark", "pova", "camon", "neo", "find",
  "apple", "iqoo", "poco", "wiko", "tcl", "twz", "benco",
  // ประเภทสินค้า: มือถือปุ่มกด
  "keypad",
]);
// คำประกอบที่ไม่ได้บอกว่าถามเรื่องอะไร (คำยาวต้องมาก่อนคำสั้น)
const PARTICLES =
  /สวัสดี|หวัดดี|สอบถาม|ความจุ|มือถือ|เครื่อง|สนใจ|หน่อย|ด้วย|รุ่น|ค่ะ|คะ|ครับ|คับ|จ้า|จ๊ะ|นะ|ขอ|ดู|สี/g;

/** ข้อความระบุชื่อรุ่นหรือยี่ห้อชัดเจนหรือไม่ (ใช้ตัดสินว่าจะตอบว่าไม่มีสินค้าได้ไหม) */
export function namesProduct(text: string): boolean {
  const tokens = tokenize(text).filter((t) => t !== "4g" && t !== "5g");
  return tokens.some((t) => BRANDS.has(t) || (/[a-z]/.test(t) && /\d/.test(t)));
}

/** คืน "model" เมื่อระบุเลขรุ่น, "brand" เมื่อมีแต่ยี่ห้อ, null เมื่อมีเนื้อหาอื่น */
export function modelOnly(text: string): "model" | "brand" | null {
  const thai = stripThaiModelWords(text).replace(PARTICLES, "").replace(/[^ก-๙]/g, "");
  if (thai) return null;

  const tokens = tokenize(text).filter((t) => t !== "4g" && t !== "5g");
  const hasNumber = tokens.some((t) => /\d/.test(t));
  const hasBrand = tokens.some((t) => BRANDS.has(t));
  // เลขรุ่น เช่น a07, c100x หรือยี่ห้อตามด้วยตัวเลข เช่น iphone 17
  if (tokens.some((t) => /[a-z]/.test(t) && /\d/.test(t)) || (hasBrand && hasNumber)) {
    return "model";
  }
  return hasBrand ? "brand" : null;
}
