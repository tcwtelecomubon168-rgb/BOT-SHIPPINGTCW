// แก้คำที่ลูกค้าพิมพ์ผิดบ่อย ให้เป็นคำที่บอทรู้จัก (ไม่ใช้ AI จึงรับได้เฉพาะแบบที่ระบุไว้)

// คำถามภาษาไทย
const THAI_TYPOS: [RegExp, string][] = [
  // ไม่รวม "ใหม่" และ "สมัย"
  [/ใหม(?!่)|ไม๊|มั๊ย|(?<!ส)มัย|ม้ย|หมั้ย/g, "ไหม"],
  [/ลาคา|ราค่า|ราาคา|(?<![ก-๙])รคา/g, "ราคา"],
  [/สะ?ต[่้๊๋็ี]?อ[กคด]/g, "สต๊อก"],
  [/(?:เท[่้]?า|(?<![ก-๙])ท่า)(?:[ไใ]ห?[รล][่้]?|[ไใ]ห(?!ม))/g, "เท่าไหร่"],
  [/กีบาท|กี่บาด/g, "กี่บาท"],
  [/บันชี|บัณชี|บัญชึ/g, "บัญชี"],
  [/สวัดดี|สวัสดึ|สัวสดี/g, "สวัสดี"],
];

export function fixTypos(text: string): string {
  let s = text.replace(/(?<![a-z])stok(?![a-z])/gi, "stock");
  for (const [pattern, word] of THAI_TYPOS) s = s.replace(pattern, word);
  return s;
}

// ชื่อยี่ห้อภาษาอังกฤษ ยอมให้ผิดได้หนึ่งตัวอักษร (ขาด เกิน ผิด หรือสลับที่)
const BRAND_NAMES = [
  "samsung", "galaxy", "oppo", "vivo", "xiaomi", "redmi", "realme", "honor", "infinix",
  "tecno", "nokia", "iphone",
];
const REAL_WORDS = new Set(["phone"]);

function oneEditApart(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.length > b.length) return a.slice(i + 1) === b.slice(i);
  if (a.length < b.length) return a.slice(i) === b.slice(i + 1);
  const swapped = a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
  return swapped || a.slice(i + 1) === b.slice(i + 1);
}

/** คืนชื่อยี่ห้อที่ลูกค้าน่าจะหมายถึง หรือ null ถ้าไม่ใกล้ยี่ห้อไหน */
export function nearBrand(word: string): string | null {
  // คำสั้นกว่า 4 ตัวเดาไม่ได้
  if (word.length < 4 || REAL_WORDS.has(word)) return null;
  return BRAND_NAMES.find((brand) => oneEditApart(word, brand)) ?? null;
}
