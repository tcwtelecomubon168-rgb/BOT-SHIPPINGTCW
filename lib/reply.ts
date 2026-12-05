import { getPrices, getStock, PriceItem, StockItem } from "./catalog";
import { GREETING_REPLY } from "./prompt";
import { search } from "./search";

const MAX_ITEMS = 15;

const ASKS_PRICE = /ราคา|เท่าไห?ร่|เท่าไร|กี่บาท|เรท|price/i;
const ASKS_STOCK = /สต[๊็]?อ[กค]|stock|มีของ|ของไหม|ของมั้ย|มีไหม|มีมั้ย|มีป่าว|เหลือ|พร้อมส่ง|กี่เครื่อง|กี่ตัว/i;
const INSTALLMENT = /ผ่อน/;
const GREETING = /^\s*(สวัสดี|หวัดดี)/;

function list<T>(items: T[], line: (item: T) => string): string {
  const lines = items.slice(0, MAX_ITEMS).map(line);
  const rest = items.length - lines.length;
  if (rest > 0) lines.push(`ยังมีอีก ${rest} รายการ รบกวนระบุรุ่นหรือความจุเพิ่มนะคะ`);
  return lines.join("\n");
}

export function formatPrices(items: PriceItem[]): string {
  return `ราคา (รวม VAT) ค่ะ\n${list(
    items,
    (i) => `${i.name}\nราคาส่ง ${i.wholesale} บาท / ราคาปลีก ${i.retail} บาท`,
  )}`;
}

export function formatStock(items: StockItem[]): string {
  return `จำนวนสต๊อกค่ะ\n${list(items, (i) =>
    i.quantity > 0 ? `${i.name} : ${i.quantity.toLocaleString("en-US")} เครื่อง` : `${i.name} : ไม่มี`,
  )}`;
}

/** คืนข้อความที่จะตอบ หรือ null ถ้าไม่ต้องตอบ (ให้พนักงานดูแลเอง) */
export async function buildReply(text: string): Promise<string | null> {
  const wantsPrice = ASKS_PRICE.test(text);
  const wantsStock = ASKS_STOCK.test(text);

  if (!INSTALLMENT.test(text) && (wantsPrice || wantsStock)) {
    const parts: string[] = [];
    if (wantsPrice) {
      const found = search(await getPrices(), text);
      if (found.length) parts.push(formatPrices(found));
    }
    if (wantsStock) {
      const found = search(await getStock(), text);
      if (found.length) parts.push(formatStock(found));
    }
    if (parts.length) return parts.join("\n\n").slice(0, 5000);
  }

  return GREETING.test(text) ? GREETING_REPLY : null;
}
