// ค้นชื่อรุ่นจากข้อความของลูกค้า โดยเทียบเป็นคำ ๆ (ไม่ใช้ AI)

import { nearBrand } from "./typos";

// คำไทยที่ลูกค้าใช้เรียกยี่ห้อ/รุ่น/สี รวมแบบที่สะกดผิดบ่อย (คำยาวต้องมาก่อนคำสั้น)
const THAI_WORDS: [RegExp, string][] = [
  [/ไอโฟ[นณรว]/g, "iphone"],
  [/ไอแพด/g, "ipad"],
  [/(?:ซัม|แซม|ซำ)ซุ[่้]?[งม]/g, "samsung"],
  [/อ[็๊]?อ?[ปบฟพ]โ[ปบ][้๊]?/g, "oppo"],
  [/ว[ีิ]โว[่้๊]?/g, "vivo"],
  [/เร[็้]?ดห?มี[่้]?/g, "redmi"],
  [/เรี?ย?[ลว]มี[่้]?/g, "realme"],
  [/[ฮอ]อน?เนอร์/g, "honor"],
  [/อินฟิ[นณ]ิ[กค]ซ?์?/g, "infinix"],
  [/กาแล็?ก?ซี่?/g, "galaxy"],
  [/เสี่?ยวหมี่/g, "xiaomi"],
  [/เทคโน/g, "tecno"],
  [/โนเกีย/g, "nokia"],
  [/โปร\s*แม็?ก(ซ์|ส์)?/g, "pro max"],
  [/โปร(?!โม)/g, "pro"],
  [/พลัส/g, "plus"],
  [/อัลตร้า/g, "ultra"],
  [/แท็บ/g, "tab"],
  [/สีดำ/g, "black"],
  [/สีขาว/g, "white"],
  [/สีฟ้า|สีน้ำเงิน/g, "blue"],
  [/สีชมพู/g, "pink"],
  [/สีเขียว/g, "green"],
  [/สีม่วง/g, "purple"],
  [/สีทอง/g, "gold"],
  [/สีเงิน/g, "silver"],
  [/สีเทา/g, "gray"],
  [/รีโน่?/g, "reno"],
  [/โน[้๊]?[ตท]/g, "note"],
  [/สมาร์[ทต]/g, "smart"],
  [/ฮอ[ตท]/g, "hot"],
  [/สปาร์[คก]/g, "spark"],
  [/โพวา|โปวา/g, "pova"],
  [/นูเบีย/g, "nubia"],
  [/ฟายด์|ไฟนด์/g, "find"],
  [/โฟลด์/g, "fold"],
  [/ฟลิป/g, "flip"],
  [/ไล[ทต]์/g, "lite"],
  [/อัลตรา/g, "ultra"],
  [/แพด/g, "pad"],
];

// ตัวอักษรในชื่อรุ่นที่เขียนเป็นไทย นับเฉพาะเมื่อติดกับตัวเลข เช่น เอ6 = a6, ซี100เอ็กซ์ = c100x
const THAI_LETTERS: [RegExp, string][] = [
  // ท้ายตัวเลข (เว้นวรรคก่อนก็ได้)
  [/(?<=\d)\s*เอ็กซ์/g, "x"],
  [/(?<=\d)\s*เอส/g, "s"],
  [/(?<=\d)\s*ซี/g, "c"],
  [/(?<=\d)\s*ไอ/g, "i"],
  // หน้าตัวเลข
  [/เอส\s*(?=\d)/g, " s"],
  [/เอ็กซ์\s*(?=\d)/g, " x"],
  [/เอ\s*(?=\d)/g, " a"],
  [/ซี\s*(?=\d)/g, " c"],
  [/วี\s*(?=\d)/g, " v"],
  [/วาย\s*(?=\d)/g, " y"],
  [/จี\s*(?=\d)/g, " g"],
  [/พี\s*(?=\d)/g, " p"],
  [/ที\s*(?=\d)/g, " t"],
];

/** แปลงคำไทยที่ใช้เรียกยี่ห้อ/รุ่น/สี เป็นคำอังกฤษ (หรือแทนด้วยค่าที่กำหนด) */
function replaceThai(text: string, to?: string): string {
  let s = text.replace(/[๐-๙]/g, (d) => String(d.charCodeAt(0) - 0x0e50));
  for (const [pattern, word] of THAI_WORDS) s = s.replace(pattern, to ?? ` ${word} `);
  for (const [pattern, letter] of THAI_LETTERS) s = s.replace(pattern, to ?? letter);
  return s;
}

// คำภาษาอังกฤษที่ไม่ใช่ชื่อรุ่น
const FILLERS = new Set([
  "stock", "price", "gb", "g", "ram", "rom", "color", "ok", "pls", "please",
  "line", "hi", "hello", "in", "vat",
]);
// คำที่ในตารางอาจไม่ได้ระบุ (ใบราคาไม่มีสี) ใช้กรองเฉพาะเมื่อมีรุ่นที่ตรง
const SOFT = new Set([
  "4g", "5g", "lte", "wifi",
  "black", "white", "blue", "pink", "green", "purple", "gold", "silver", "gray", "grey",
]);
// คำที่แยกรุ่นย่อยออกจากรุ่นหลัก
const VARIANTS = ["pro", "max", "plus", "ultra", "lite", "fe", "mini", "air", "e"];

/** ตัดคำไทยที่ใช้เรียกยี่ห้อ/รุ่น/สีออก เพื่อดูว่าเหลือข้อความอื่นหรือไม่ */
export function stripThaiModelWords(text: string): string {
  return replaceThai(text, " ");
}

// คำอังกฤษในชื่อรุ่นที่ลูกค้ามักพิมพ์ติดกัน เช่น redminote, oppoa6c
const GLUED_WORDS = [
  "samsung", "galaxy", "oppo", "vivo", "xiaomi", "redmi", "realme", "honor", "infinix",
  "tecno", "nokia", "nubia", "zte", "iphone", "ipad", "reno", "find", "note", "smart", "hot",
  "spark", "pova", "camon", "neo", "pro", "max", "plus", "ultra", "lite", "fold", "flip",
  "pad", "tab", "black", "white", "blue", "pink", "green", "purple", "gold", "silver",
  "gray", "grey",
];

/** แยกคำที่ติดกันออกเป็นคำ ๆ คืน null ถ้าแยกได้ไม่ครบทั้งก้อน */
function splitWords(run: string): string[] | null {
  if (!run) return [];
  for (const word of GLUED_WORDS) {
    if (!run.startsWith(word)) continue;
    const rest = splitWords(run.slice(word.length));
    if (rest) return [word, ...rest];
  }
  return null;
}

/** จัดการเว้นวรรคในชื่อรุ่นให้เป็นแบบเดียวกัน ไม่ว่าจะพิมพ์ติดหรือแยก */
function normalizeSpacing(text: string): string {
  return (
    text
      .replace(/(?<![a-z])z(?=fold|flip)/g, "z ")
      .replace(/[a-z]+/g, (run: string, at: number, all: string) => {
        const words = splitWords(run);
        if (words) return words.join(" ");
        // ตัวอักษรท้ายเป็นต้นเลขรุ่น เช่น oppoa6c = oppo a6c
        const beforeDigit = /\d/.test(all.charAt(at + run.length));
        const head = beforeDigit ? splitWords(run.slice(0, -1)) : null;
        if (head?.length) return `${head.join(" ")} ${run.slice(-1)}`;
        // ยี่ห้อที่สะกดผิด เช่น relme, relmec100x
        const brand = nearBrand(run);
        if (brand) return brand;
        const typed = beforeDigit ? nearBrand(run.slice(0, -1)) : null;
        return typed ? `${typed} ${run.slice(-1)}` : run;
      })
      // พิมพ์ตัว o แทนเลขศูนย์ เช่น ao7 = a07 (ยกเว้น go3 ซึ่งเป็นชื่อรุ่น)
      .replace(/(?<![a-z])([a-fh-z])o(?=\d)/g, "$10")
      // สีที่ติดท้ายเลขรุ่น เช่น a07black
      .replace(/(\d)(?=(black|white|blue|pink|green|purple|gold|silver|gray|grey))/g, "$1 ")
      // "a 07" = a07 (ไม่รวมตัวเลขที่เป็นความจุ เช่น "A07 T 4/64GB")
      .replace(/(?<![a-z0-9.])([acsvygpxmt])\s+(?=\d{1,3}(?!\d)(?!\s*(?:[/+]|gb)))/g, "$1")
      // "a07 s" = a07s, "c100 x" = c100x
      .replace(/(?<![a-z])([a-z]\d+)\s+([scxi])(?![a-z0-9])/g, "$1$2")
  );
}

export function tokenize(text: string): string[] {
  let s = normalizeSpacing(replaceThai(text.toLowerCase()));
  s = s
    // จำนวนที่สั่ง เช่น "2 เครื่อง" ไม่ใช่ส่วนของชื่อรุ่น
    .replace(/\d+\s*(เครื่อง|ตัว|อัน|ชิ้น|กล่อง|เดือน|บาท)/g, " ")
    .replace(/wi-fi/g, "wifi")
    .replace(/(\d)\s*\+\s*(?=\d)/g, "$1 ")
    .replace(/\+/g, " plus ")
    .replace(/(\d+)\s*gb(?![a-z])/g, "$1 ")
    .replace(/(\d{2,})g(?![a-z])/g, "$1 ")
    .replace(/promax/g, "pro max")
    .replace(/(\d)(?=(plus|pro|max|ultra|lite|neo)(?![a-z]))/g, "$1 ")
    .replace(/(\d)\s*pm(?![a-z])/g, "$1 pro max")
    .replace(/(?<![a-z])ip\s*(?=\d)/g, "iphone ")
    .replace(/(?<![a-z])mi\s*(?=\d)/g, "xiaomi ")
    // ชื่อซีรีส์เขียนติดหรือเว้นวรรคก็ได้ เช่น smart20 = smart 20 (ส่วน a07, c100x ยังติดกัน)
    .replace(/([a-z]{3,}|(?<![a-z])go)(?=\d)/g, "$1 ");
  return (s.match(/[a-z0-9]+(\.[0-9]+)?/g) ?? []).filter((t) => !FILLERS.has(t));
}

// ความจุแบบ แรม/รอม เช่น 4/128 หรือ 4+128
const SPEC = /(?<!\d)\d{1,2}\s*[/+]\s*\d{2,4}(?!\d)/g;

export function search<T extends { tokens: Set<string> }>(items: T[], question: string): T[] {
  // ถามหลายความจุพร้อมกัน เช่น "4/128 6/128" หมายถึงเอาทุกสเปคที่ถาม
  const specs = question.match(SPEC) ?? [];
  if (specs.length > 1) {
    const base = question.replace(SPEC, " ");
    return [...new Set(specs.flatMap((spec) => search(items, `${base} ${spec}`)))];
  }

  const query = tokenize(question);
  // ต้องมีชื่อรุ่นหรือยี่ห้อ ตัวเลขอย่างเดียวไม่พอ
  if (!query.some((t) => /[a-z]/.test(t) && !SOFT.has(t))) return [];

  // "มีรุ่นไหนบ้าง" คือขอดูทุกรุ่นย่อย รวมรุ่น T เช่น 17 = 17T, 17T Pro ด้วย
  const listAll = /รุ่นไหน|รุ่นอะไร|กี่รุ่น/.test(question);
  const has = (item: T, t: string) =>
    item.tokens.has(t) || (listAll && /^\d+$/.test(t) && item.tokens.has(`${t}t`));

  let found = items.filter((item) => query.every((t) => SOFT.has(t) || has(item, t)));
  // ถาม Xiaomi + เลขรุ่น (Mi 17) ไม่ได้หมายถึง Redmi
  if (query.includes("xiaomi") && !query.includes("redmi") && query.some((t) => /^\d/.test(t))) {
    const narrowed = found.filter((item) => !item.tokens.has("redmi"));
    if (narrowed.length) found = narrowed;
  }
  for (const soft of query.filter((t) => SOFT.has(t))) {
    const narrowed = found.filter((item) => item.tokens.has(soft));
    if (narrowed.length) found = narrowed;
  }
  // ถามแค่ยี่ห้อหรือซีรีส์ (ไม่มีเลขรุ่น) ต้องได้ครบทุกรุ่นย่อย
  if (listAll || !query.some((t) => !SOFT.has(t) && /[0-9]/.test(t))) return found;
  // ถ้ามีรุ่นที่ตรงตัว (ถาม "17" ไม่ได้หมายถึง "17 Pro") ให้เอาเฉพาะรุ่นนั้น
  const exact = found.filter((item) =>
    VARIANTS.every((v) => item.tokens.has(v) === query.includes(v)),
  );
  return exact.length ? exact : found;
}
