import type { messagingApi } from "@line/bot-sdk";
import { asksAccount, bankCard } from "./bank";
import { inBudget, parseBudget } from "./budget";
import { priceCard, stockCard } from "./cards";
import { getPrices, getStock, type StockItem } from "./catalog";
import { askedColors, stripColors, type Color } from "./colors";
import { isFollowUp, recall, remember } from "./context";
import { modelOnly, namesProduct } from "./model-only";
import { GREETING_REPLY } from "./prompt";
import { search, tokenize } from "./search";
import { fixTypos } from "./typos";

const ASKS_PRICE = /ราคา|กี่บาท|เรท|price/i;
// "เท่าไหร่" เฉย ๆ นับเป็นถามราคา เว้นแต่เป็นการถามสต๊อก เช่น "สต๊อกมีเท่าไหร่"
const HOW_MUCH = /เท่าไห?ร่|เท่าไร/;
const ASKS_STOCK = /สต[๊็]?อ[กค]|stock|มีของ|ของไหม|ของมั้ย|มีไหม|มีมั้ย|มีป่าว|เหลือ|พร้อมส่ง|กี่เครื่อง|กี่ตัว|มีกี่(?!สี)|มีเท่าไห?ร่|มีเท่าไร/i;
// "มี A07s ไหม" มีชื่อรุ่นคั่นกลาง ไม่นับถ้าถามเรื่องราคา โปร ประกัน หรือของแถม
const HAS_ITEM = /มี(?!.*(ราคา|โปร(?:โม)|ประกัน|แถม|บริการ)).*(ไหม|มั้ย|มั๊ย|ป่าว|หรือเปล่า|รึเปล่า)/;
// ถามสี ตอบด้วยการ์ดสต๊อกซึ่งแยกรายการตามสี
const ASKS_COLOR = /สีอะไร|สีไหน|กี่สี|มีสี/;
const INSTALLMENT = /ผ่อน/;
const GREETING = /^\s*(สวัสดี|หวัดดี)/;

// "ST" เป็นคำเดี่ยวหรือติดหน้าชื่อรุ่น (STA07s) ไม่นับตัวอักษรที่อยู่ในคำอื่น เช่น stock หรือ 1st
const WITH_QUANTITY =
  /(?<![a-z0-9])st(?![a-z0-9])|(?<![a-z0-9])st(?=[acsvygpxm]\d|iphone|ipad|samsung|oppo|vivo|redmi|realme|honor|infinix|tecno)/i;

// สินค้าที่ลูกค้าเรียกเป็นภาษาไทยโดยไม่มีชื่อรุ่น
const ACCESSORY = /ชาร์จ|หูฟัง|เคส|ฟิล์ม|แบตสำรอง|พาวเวอร์แบงค์|นาฬิกา|ลำโพง|แท็บเล็ต|มือถือ|โทรศัพท์/;

export const NO_STOCK_REPLY =
  "ขณะนี้ไม่พบรุ่นนี้ในสต๊อกค่ะ แอดมินขอส่งต่อให้พนักงานตรวจสอบให้นะคะ";
export const NO_PRICE_REPLY = "แอดมินขอส่งเรื่องให้เจ้าหน้าที่ติดต่อกลับ";
export const ASK_BRAND_REPLY =
  "ต้องการราคาแบรนด์ไหนคะ เช่น Samsung, OPPO, vivo, Xiaomi, Realme, Honor, Infinix, Tecno, ZTE, Nokia พิมพ์ได้เลยค่ะ เช่น ราคา OPPO";
export const ASK_MODEL_REPLY = "รบกวนแจ้งชื่อรุ่นด้วยนะคะ เช่น ราคา A07 หรือ สต๊อก A07";

/** คืนข้อความที่จะตอบ หรือ null ถ้าไม่ต้องตอบ (ให้พนักงานดูแลเอง) */
export async function buildReply(
  text: string,
  chat?: string,
): Promise<messagingApi.Message[] | null> {
  // ภาษาไทยไม่เว้นวรรคระหว่างคำ ตัดช่องว่างที่แทรกมาออกก่อน เช่น "มี ของ ไหม"
  text = text.replace(/(?<=[ก-๙])\s+(?=[ก-๙])/g, "");
  text = fixTypos(text);

  if (!asksAccount(text)) return buildProductReply(text, chat);

  // ถามเลขบัญชีพร้อมเรื่องสินค้า ให้ส่งทั้งสองอย่าง และยังส่งเลขบัญชีได้แม้ดึงชีทไม่สำเร็จ
  const products = await buildProductReply(text, chat).catch(() => null);
  const keep = products?.filter(
    (m) =>
      m.type === "flex" ||
      ![GREETING_REPLY, ASK_BRAND_REPLY, ASK_MODEL_REPLY].includes((m as messagingApi.TextMessage).text),
  );
  return [...(keep ?? []), bankCard()];
}

/** การ์ดสต๊อก ถ้าถามสีที่ไม่มี จะบอกว่าสีนั้นไม่มี แล้วแสดงสีที่มี */
function stockMessages(
  found: StockItem[],
  colors: Color[],
  showQuantity: boolean,
): messagingApi.Message[] {
  if (!colors.length) return [stockCard(found, showQuantity)];

  const inStock = found.filter((item) => item.quantity > 0);
  const has = (color: Color) => inStock.some((item) => color.inName.test(item.name));
  const missing = colors.filter((color) => !has(color));
  if (!missing.length) {
    const matched = inStock.filter((item) => colors.some((c) => c.inName.test(item.name)));
    return [stockCard(matched, showQuantity)];
  }

  const none = `${missing.map((c) => `สี${c.label}`).join(" ")} ไม่มีค่ะ`;
  if (!inStock.length) return [{ type: "text", text: `${none} ตอนนี้รุ่นนี้ไม่มีสีอื่นในสต๊อกค่ะ` }];
  return [{ type: "text", text: `${none} สีที่มีตามนี้ค่ะ` }, stockCard(inStock, showQuantity)];
}

async function buildProductReply(
  text: string,
  chat?: string,
): Promise<messagingApi.Message[] | null> {
  // คำว่า ST คือขอดูสต๊อกแบบมีจำนวน ตัดออกก่อนค้นชื่อรุ่น
  const showQuantity = WITH_QUANTITY.test(text);
  if (showQuantity) text = text.replace(new RegExp(WITH_QUANTITY, "gi"), " ").trim();

  const asksStock = showQuantity || ASKS_STOCK.test(text) || HAS_ITEM.test(text);
  let wantsStock = asksStock || ASKS_COLOR.test(text);
  let wantsPrice = ASKS_PRICE.test(text) || (!asksStock && HOW_MUCH.test(text));
  const asksPrice = wantsPrice; // ลูกค้าถามราคาเอง ไม่ใช่แค่พิมพ์ชื่อรุ่น

  const colors = askedColors(text);

  // พิมพ์แค่ชื่อรุ่น ตอบทั้งราคาและสต๊อก ถ้าพิมพ์แค่ยี่ห้อ ตอบราคา
  if (!wantsPrice && !wantsStock) {
    const only = modelOnly(colors.length ? stripColors(text) : text);
    wantsPrice = only !== null;
    wantsStock = only === "model";
    // "Mi 17 มีรุ่นไหนบ้าง" ตอบรายการรุ่นพร้อมราคา
    if (/รุ่นไหน|รุ่นอะไร|กี่รุ่น/.test(text) && namesProduct(text)) wantsPrice = true;
  }

  if (!INSTALLMENT.test(text)) {
    const budget = parseBudget(text);
    if (budget) {
      const found = inBudget(await getPrices(), budget);
      return found.length ? [priceCard(found)] : [{ type: "text", text: NO_PRICE_REPLY }];
    }

    // ขอราคาแยกแบรนด์แต่ยังไม่บอกว่าแบรนด์ไหน
    if (wantsPrice && /แบรนด์|ยี่ห้อ/.test(text) && !tokenize(text).some((t) => /[a-z]/.test(t))) {
      return [{ type: "text", text: ASK_BRAND_REPLY }];
    }

    // ถามต่อโดยไม่บอกรุ่น ให้ใช้รุ่นที่ถามล่าสุด
    const followUp = isFollowUp(colors.length ? stripColors(text) : text);
    // "สีแดงล่ะคะ" ต่อจากรุ่นที่ถามไว้ คือถามสต๊อก
    if (followUp && colors.length && !wantsPrice) wantsStock = true;
    const previous = followUp && chat ? await recall(chat) : undefined;
    const query = previous ? `${previous} ${text}` : text;

    if (wantsPrice || wantsStock) {
      const cards: messagingApi.Message[] = [];
      const prices = wantsPrice ? search(await getPrices(), query) : [];
      if (prices.length) cards.push(priceCard(prices));

      const aboutProduct = namesProduct(query) || ACCESSORY.test(text);
      // ถามราคาแต่ไม่มีราคาให้ ส่งเรื่องต่อเจ้าหน้าที่ ("เท่าไหร่" เฉย ๆ ต้องเป็นเรื่องสินค้า)
      let noPrice =
        asksPrice &&
        !prices.length &&
        (ASKS_PRICE.test(text) || aboutProduct) &&
        !(followUp && !previous);

      // พิมพ์แค่ชื่อรุ่นหรือยี่ห้อแล้วไม่มีราคา ให้เช็กสต๊อกแทน
      if (wantsStock || (!asksPrice && !prices.length && aboutProduct)) {
        const found = search(await getStock(), colors.length ? stripColors(query) : query);
        if (found.length) cards.push(...stockMessages(found, colors, showQuantity));
        else if (aboutProduct) {
          cards.push({ type: "text", text: NO_STOCK_REPLY });
          noPrice = false; // ข้อความนี้ส่งต่อพนักงานอยู่แล้ว ไม่ต้องส่งซ้ำ
        }
      }
      if (noPrice) cards.push({ type: "text", text: NO_PRICE_REPLY });
      // จำเฉพาะข้อความที่บอกรุ่นเอง
      if (chat && !followUp) await remember(chat, text);
      if (cards.length) return cards;
      if (followUp && !previous) return [{ type: "text", text: ASK_MODEL_REPLY }];
    }
  }

  return GREETING.test(text) ? [{ type: "text", text: GREETING_REPLY }] : null;
}
