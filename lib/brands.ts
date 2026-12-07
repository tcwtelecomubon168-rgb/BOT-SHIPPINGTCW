// แถบหัวชื่อแบรนด์บนการ์ด ใช้สีประจำแบรนด์ตามตารางของร้าน

export type Brand = { name: string; background: string; text: string };

const WHITE = "#FFFFFF";
const DARK = "#1D1D1F";
// ยี่ห้อที่ไม่ได้กำหนดสีไว้: พื้นเขียวอ่อน ตัวหนังสือเขียว
const PLAIN = { background: "#E8F3EC", text: "#0B7A3B" };

const brand = (name: string, tokens: string[], background: string, text = WHITE) => ({
  name,
  tokens,
  background,
  text,
});
const plain = (name: string, ...tokens: string[]) => ({ name, tokens, ...PLAIN });

// เรียงจากคำที่เจาะจงก่อน เช่น Redmi และ POCO ต้องมาก่อน Xiaomi
const BRANDS = [
  brand("APPLE", ["apple", "iphone", "ipad"], DARK),
  brand("SAMSUNG", ["samsung", "galaxy"], "#1428A0"),
  brand("OPPO", ["oppo"], "#0B7A3B"),
  brand("IQOO", ["iqoo"], "#415FFF"),
  brand("VIVO", ["vivo"], "#415FFF"),
  brand("REALME", ["realme"], "#FFC915", DARK),
  brand("REDMI", ["redmi"], "#E85F00"),
  brand("POCO", ["poco"], "#E85F00"),
  brand("XIAOMI", ["xiaomi"], "#E85F00"),
  brand("HUAWEI", ["huawei"], "#C7000B"),
  brand("ONEPLUS", ["oneplus"], "#EB0028"),
  brand("ZTE", ["zte", "nubia"], "#007FC4"),
  brand("MEIZU", ["meizu"], "#E0321F"),
  brand("LENOVO", ["lenovo"], "#E2231A"),
  brand("SONY", ["sony", "xperia"], "#1B2A5B"),
  brand("ASUS", ["asus"], "#00539B"),
  brand("NOKIA", ["nokia"], "#124191"),
  brand("LG", ["lg"], "#A50034"),
  brand("GOOGLE", ["google", "pixel"], "#1A73E8"),
  brand("BLACKBERRY", ["blackberry"], DARK),
  brand("MOTOROLA", ["motorola", "moto"], DARK),
  brand("HONOR", ["honor"], "#00758F"),
  brand("INFINIX", ["infinix"], "#4A7A12"),
  brand("TECNO", ["tecno"], "#00639C"),
  // สองสีนี้ค้นจากเว็บรวมโลโก้ ไม่ใช่เอกสารทางการของแบรนด์
  brand("WIKO", ["wiko"], "#00B2A9", DARK),
  brand("TCL", ["tcl"], "#ED1C24"),
  plain("HMD", "hmd"),
  plain("TWZ", "twz"),
  plain("BENCO", "benco"),
  plain("ALLDOCUBE", "alldocube"),
];
const OTHER: Brand = { name: "อื่น ๆ", ...PLAIN };

export function brandOf(item: { tokens: Set<string> }): Brand {
  return BRANDS.find((b) => b.tokens.some((t) => item.tokens.has(t))) ?? OTHER;
}
