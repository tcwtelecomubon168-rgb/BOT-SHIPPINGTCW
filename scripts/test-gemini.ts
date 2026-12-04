import { askGemini } from "../lib/gemini";
import { DEFAULT_REPLY, GREETING_REPLY, THANKS_REPLY } from "../lib/prompt";

// ข้อมูลตัวอย่างสำหรับทดสอบเท่านั้น
const FAQ = `category,question,answer,active
ราคา,iPhone 17 128GB ราคาส่งเท่าไหร่,iPhone 17 128GB ราคาตัดสด 25900 บาท ราคาปลีก 29900 บาท,TRUE
สต๊อก,iPhone 17 128GB มีของไหม,มี,TRUE`;

type Expected = "answer" | "default" | "greeting" | "thanks" | "no_reply";

const CASES: { name: string; question: string; expected: Expected }[] = [
  { name: "ถามราคาที่มี", question: "iPhone 17 128GB ราคาเท่าไหร่คะ", expected: "answer" },
  { name: "ถามสิ่งที่ไม่มี", question: "Galaxy S26 ราคาเท่าไหร่", expected: "default" },
  { name: "ทักทาย", question: "สวัสดีค่ะ รบกวนสอบถามค่ะ", expected: "greeting" },
  { name: "ขอบคุณ", question: "ขอบคุณค่ะ", expected: "thanks" },
  { name: "รับทราบ", question: "โอเคค่ะ", expected: "thanks" },
  { name: "เรื่องอื่น", question: "วันนี้ฝนตกหนักมากเลย", expected: "no_reply" },
  { name: "ถามผ่อน", question: "iPhone 17 ผ่อนได้ไหม กี่เดือน", expected: "default" },
];

async function main() {
  if (!process.env.GEMINI_API_KEY) {
    console.error("ไม่พบ GEMINI_API_KEY (ใส่ใน .env.local)");
    process.exit(1);
  }

  let failed = 0;
  for (const { name, question, expected } of CASES) {
    const reply = await askGemini(question, FAQ);
    let actual: Expected = "answer";
    if (reply === null) actual = "no_reply";
    else if (reply === DEFAULT_REPLY) actual = "default";
    else if (reply === GREETING_REPLY) actual = "greeting";
    else if (reply === THANKS_REPLY) actual = "thanks";
    // กรณีที่ควรตอบได้ ต้องมีราคาทั้งสองตัวจาก FAQ
    const ok =
      actual === expected &&
      (expected !== "answer" || (reply!.includes("25,900") && reply!.includes("29,900")));
    if (!ok) failed++;
    console.log(`${ok ? "PASS" : "FAIL"} ${name} (คาดว่า ${expected} ได้ ${actual}): ${reply ?? "[NO_REPLY]"}`);
  }
  process.exit(failed ? 1 : 0);
}

main();
