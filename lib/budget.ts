// ค้นรุ่นตามช่วงราคาส่ง เช่น "ขอรุ่นราคาประมาณ 2000-3000"
import type { PriceItem } from "./catalog";
import { tokenize } from "./search";

export type Budget = { min: number; max: number; rest: string; highFirst: boolean };

const MIN_PRICE = 500; // ตัวเลขน้อยกว่านี้ถือว่าเป็นสเปคหรือจำนวน ไม่ใช่งบ
const NUM = String.raw`(\d[\d,]*(?:\.\d+)?)\s*(พัน|หมื่น)?`;
const UNIT: Record<string, number> = { พัน: 1_000, หมื่น: 10_000 };
const TOPIC = /ราคา|งบ|รุ่น|บาท|(?:พัน|หมื่น)\s*ต้น/;
const THAI_NUMBERS = ["หนึ่ง", "สอง", "สาม", "สี่", "ห้า", "หก", "เจ็ด", "แปด", "เก้า"];

const value = (digits: string, unit?: string) =>
  Number(digits.replace(/,/g, "")) * (unit ? UNIT[unit] : 1);

const PATTERNS: [RegExp, (m: RegExpMatchArray) => [number, number]][] = [
  // "พันต้นๆ" = ไม่เกิน 2 พัน, "หมื่นต้นๆ" = ไม่เกิน 2 หมื่น, "3 พันต้นๆ" = 3,000-4,000
  [
    new RegExp(String.raw`(\d+|${THAI_NUMBERS.join("|")})?\s*(พัน|หมื่น)\s*ต้น\s*ๆ*`),
    (m) => {
      const n = m[1] ? THAI_NUMBERS.indexOf(m[1]) + 1 || Number(m[1]) : 1;
      return [n > 1 ? n * UNIT[m[2]] : 0, (n + 1) * UNIT[m[2]]];
    },
  ],
  // 2000-3000, 2 พัน ถึง 3 พัน
  [
    new RegExp(String.raw`${NUM}\s*(?:-|–|~|ถึง)\s*${NUM}`),
    (m) => {
      const a = value(m[1], m[2] ?? m[4]); // "2-3 พัน" ใช้หน่วยท้าย
      const b = value(m[3], m[4]);
      return [Math.min(a, b), Math.max(a, b)];
    },
  ],
  [new RegExp(String.raw`(?:ไม่เกิน|ต่ำกว่า|งบ)[^\d]{0,12}${NUM}`), (m) => [0, value(m[1], m[2])]],
  [new RegExp(String.raw`${NUM}\s*(?:บาท)?\s*ขึ้นไป`), (m) => [value(m[1], m[2]), Infinity]],
  // "ประมาณ 3000" ให้เผื่อบวกลบ 10%
  [
    new RegExp(String.raw`(?:ประมาณ|ราว ?ๆ?|ช่วง|แถว ?ๆ?)\s*(?:ราคา)?\s*${NUM}`),
    (m) => {
      const n = value(m[1], m[2]);
      return [Math.round(n * 0.9), Math.round(n * 1.1)];
    },
  ],
];

export function parseBudget(text: string): Budget | null {
  if (!TOPIC.test(text)) return null;
  for (const [pattern, range] of PATTERNS) {
    const match = text.match(pattern);
    if (!match) continue;
    const [min, max] = range(match);
    if (Math.min(max, min || max) < MIN_PRICE) continue;
    // "ต้นๆ" ช่วงกว้างจนเกินการ์ด ให้เรียงแพงก่อน รุ่นที่ใกล้งบที่ถามจะไม่ถูกตัด
    return { min, max, rest: text.replace(match[0], " "), highFirst: match[0].includes("ต้น") };
  }
  return null;
}

const OPTIONAL = new Set(["4g", "5g", "lte", "wifi"]);

/** รุ่นที่ราคาส่งอยู่ในช่วง ปกติเรียงจากถูกไปแพง ถ้าระบุยี่ห้อมาด้วยจะกรองตามยี่ห้อ */
export function inBudget(items: PriceItem[], { min, max, rest, highFirst }: Budget): PriceItem[] {
  const price = (item: PriceItem) => Number(item.wholesale.replace(/,/g, ""));
  const words = tokenize(rest).filter((t) => /[a-z]/.test(t) && !OPTIONAL.has(t));
  return items
    .filter((item) => price(item) >= min && price(item) <= max)
    .filter((item) => words.every((w) => item.tokens.has(w)))
    .sort((a, b) => (highFirst ? price(b) - price(a) : price(a) - price(b)));
}
