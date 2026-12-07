// สีที่ลูกค้าถาม และชื่อสีในสต๊อกที่นับเป็นสีนั้น

export type Color = {
  label: string; // ชื่อที่ใช้ตอบลูกค้า
  asked: string; // คำที่ลูกค้าพิมพ์
  inName: RegExp; // คำในชื่อสินค้าที่นับเป็นสีนี้
};

// ทอง เงิน ส้ม ต้องมีคำว่า "สี" นำหน้า เพราะคำเดี่ยวมีความหมายอื่น เช่น โอนเงิน
const COLORS: Color[] = [
  { label: "ดำ", asked: "(?:สี)?ดำ|black", inName: /black|charcoal|midnight(?!\s*(?:blue|green))|night (?:sky|pulse)|matte$|nokia.*titanium|ดำ/i },
  { label: "ขาว", asked: "(?:สี)?ขาว|white", inName: /white|starlight|snow|cream|ขาว/i },
  { label: "น้ำเงิน", asked: "(?:สี)?น้ำเงิน", inName: /blue|navy|ultramarine|น้ำเงิน/i },
  { label: "ฟ้า", asked: "(?:สี)?(?<!ไฟ)ฟ้า|blue", inName: /blue|cyan|ultramarine|glacier|ฟ้า/i },
  { label: "ชมพู", asked: "(?:สี)?ชมพู|pink", inName: /pink|blush|rose(?!\s*gold)|ชมพู/i },
  { label: "เขียว", asked: "(?:สี)?เขียว|green", inName: /green|sage|mint|lime|pistachio|teal|เขียว/i },
  { label: "ม่วง", asked: "(?:สี)?ม่วง|purple|violet", inName: /purple|violet|lavender|lilac|ม่วง/i },
  { label: "ทอง", asked: "สีทอง|(?<![a-z])gold", inName: /gold|ทอง/i },
  { label: "เงิน", asked: "สีเงิน|silver", inName: /silver|sliver|(?:polaris|lunar) titanium|(?<!น้ำ)เงิน/i },
  { label: "เทา", asked: "(?:สี)?เทา(?!ไ)|gr[ae]y", inName: /gr[ae]y|graphite|shine titanium|เทา(?!เนียม)/i },
  { label: "ส้ม", asked: "สีส้ม|orange", inName: /orange|peach|coral(?!red)|ส้ม/i },
  { label: "แดง", asked: "(?:สี)?แดง|(?<![a-z])red(?![a-z])", inName: /(?<![a-z])red(?![a-z])|coralred|burgundy|แดง/i },
  { label: "เหลือง", asked: "(?:สี)?เหลือง|yellow", inName: /yellow|เหลือง/i },
  { label: "ทะเลทราย", asked: "(?:สี)?ทะเลทราย|desert", inName: /desert|ทะเลทราย/i },
  { label: "น้ำตาล", asked: "(?:สี)?น้ำตาล|brown", inName: /brown|น้ำตาล/i },
];

const pattern = (color: Color) => new RegExp(color.asked, "i");
const ANY_COLOR = new RegExp(COLORS.map((c) => c.asked).join("|"), "gi");

export function askedColors(text: string): Color[] {
  const found = COLORS.filter((color) => pattern(color).test(text));
  // "blue" ตรงทั้งฟ้าและน้ำเงิน นับครั้งเดียว
  return found.filter((c) => !(c.label === "ฟ้า" && found.some((o) => o.label === "น้ำเงิน")));
}

/** ตัดคำสีออก เพื่อค้นรุ่นก่อนแล้วค่อยดูว่ามีสีที่ถามหรือไม่ */
export function stripColors(text: string): string {
  return text.replace(ANY_COLOR, " ");
}
