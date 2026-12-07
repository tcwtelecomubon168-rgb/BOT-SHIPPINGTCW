// การ์ด (LINE Flex Message) สำหรับราคาและสต๊อก
import type { messagingApi } from "@line/bot-sdk";
import { brandOf, type Brand } from "./brands";
import type { PriceItem, StockItem } from "./catalog";

const PAGE_SIZE = 5; // เกินนี้ขึ้นหน้าใหม่ เลื่อนดูทางขวา
const MAX_PAGES = 12; // ลิมิตของ LINE
const MAX_CAROUSEL_BYTES = 50_000; // ลิมิตของ LINE
const ALT_TEXT_LIMIT = 400;
const DARK = "#222222";
const GREY = "#777777";

type Component = messagingApi.FlexComponent;

function priceRow(label: string, value: string, color: string): Component {
  return {
    type: "box",
    layout: "horizontal",
    contents: [
      { type: "text", text: label, size: "sm", color: GREY, flex: 2 },
      { type: "text", text: `${value} บาท`, size: "sm", color, weight: "bold", align: "end", flex: 3 },
    ],
  };
}

function priceBlock(item: PriceItem): Component {
  return {
    type: "box",
    layout: "vertical",
    spacing: "xs",
    contents: [
      { type: "text", text: item.name, size: "sm", weight: "bold", color: DARK, wrap: true },
      priceRow("ราคาส่ง", item.wholesale, "#C62828"),
      priceRow("ราคาปลีก", item.retail, DARK),
    ],
  };
}

// ปกติแสดงแค่ว่ามีหรือไม่มี จะแสดงจำนวนเมื่อพิมพ์ ST มาด้วย
function availabilityRow(label: string, quantity: number, showQuantity: boolean): Component {
  const inStock = quantity > 0;
  const available = showQuantity ? `${quantity.toLocaleString("en-US")} เครื่อง` : "มี";
  return {
    type: "box",
    layout: "horizontal",
    contents: [
      { type: "text", text: label, size: "sm", color: GREY, flex: 3 },
      {
        type: "text",
        text: inStock ? available : "ไม่มี",
        size: "sm",
        weight: "bold",
        color: inStock ? "#2E7D32" : "#C62828",
        align: "end",
        flex: 2,
      },
    ],
  };
}

function stockBlock(item: StockItem, showQuantity: boolean): Component {
  return {
    type: "box",
    layout: "vertical",
    spacing: "xs",
    contents: [
      { type: "text", text: item.name, size: "sm", weight: "bold", color: DARK, wrap: true },
      ...item.warehouses.map((w) => availabilityRow(`คลัง ${w.name}`, w.quantity, showQuantity)),
      ...(showQuantity ? [availabilityRow("รวม", item.quantity, true)] : []),
    ],
  };
}

// แถบชื่อแบรนด์คั่นก่อนสินค้าของแบรนด์นั้น
function brandBar(brand: Brand): Component {
  return {
    type: "box",
    layout: "vertical",
    backgroundColor: brand.background,
    cornerRadius: "md",
    paddingAll: "sm",
    paddingStart: "md",
    contents: [{ type: "text", text: brand.name, size: "sm", weight: "bold", color: brand.text }],
  };
}

type Entry = { brand: Brand; block: Component };

function bubble(
  title: string,
  subtitle: string,
  color: string,
  entries: Entry[],
  rest: number,
): messagingApi.FlexBubble {
  // ขึ้นหน้าใหม่หรือเปลี่ยนแบรนด์ให้ใส่แถบแบรนด์ แบรนด์เดียวกันคั่นด้วยเส้น
  const body: Component[] = entries.flatMap(({ brand, block }, i) =>
    brand.name === entries[i - 1]?.brand.name
      ? [{ type: "separator" } as Component, block]
      : [brandBar(brand), block],
  );
  if (rest > 0) {
    body.push(
      { type: "separator" },
      {
        type: "text",
        text: `ยังมีอีก ${rest} รายการ รบกวนระบุรุ่นหรือความจุเพิ่มนะคะ`,
        size: "xs",
        color: GREY,
        wrap: true,
      },
    );
  }

  return {
    type: "bubble",
    size: "mega",
    header: {
      type: "box",
      layout: "vertical",
      backgroundColor: color,
      paddingAll: "lg",
      contents: [
        { type: "text", text: title, color: "#FFFFFF", weight: "bold", size: "lg" },
        { type: "text", text: subtitle, color: "#FFFFFF", size: "xs" },
      ],
    },
    body: { type: "box", layout: "vertical", spacing: "md", contents: body },
  };
}

// altText คือข้อความที่เห็นในแจ้งเตือนและรายการแชต
function flex(
  title: string,
  items: { name: string }[],
  contents: messagingApi.FlexContainer,
): messagingApi.FlexMessage {
  const altText = `${title}: ${items.map((item) => item.name).join(", ")}`.slice(0, ALT_TEXT_LIMIT);
  return { type: "flex", altText, contents };
}

/** แบ่งรายการเป็นหน้า ๆ ถ้ามีหลายหน้าจะเป็นการ์ดเลื่อนทางขวา */
function paged<T extends { name: string; tokens: Set<string> }>(
  title: string,
  color: string,
  items: T[],
  block: (item: T) => Component,
): messagingApi.FlexMessage {
  let pages = Math.min(Math.ceil(items.length / PAGE_SIZE), MAX_PAGES);

  for (;;) {
    // เลือกรายการที่จะแสดงก่อน แล้วจึงจัดกลุ่มตามแบรนด์ (ลำดับภายในแบรนด์คงเดิม)
    const entries = items
      .slice(0, pages * PAGE_SIZE)
      .map((item) => ({ brand: brandOf(item), block: block(item) }))
      .sort((a, b) => a.brand.name.localeCompare(b.brand.name));
    const bubbles = Array.from({ length: pages }, (_, page) => {
      const start = page * PAGE_SIZE;
      return bubble(
        title,
        pages > 1 ? `TCW · หน้า ${page + 1}/${pages} (เลื่อนดูทางขวา)` : "TCW",
        color,
        entries.slice(start, start + PAGE_SIZE),
        page === pages - 1 ? items.length - pages * PAGE_SIZE : 0,
      );
    });
    const contents: messagingApi.FlexContainer =
      pages > 1 ? { type: "carousel", contents: bubbles } : bubbles[0];
    // ใหญ่เกินลิมิตให้ลดจำนวนหน้าลง
    if (pages === 1 || Buffer.byteLength(JSON.stringify(contents)) <= MAX_CAROUSEL_BYTES) {
      return flex(title, items, contents);
    }
    pages--;
  }
}

export function priceCard(items: PriceItem[]): messagingApi.FlexMessage {
  return paged("ราคา (รวม VAT)", "#0D47A1", items, priceBlock);
}

export function stockCard(items: StockItem[], showQuantity = false): messagingApi.FlexMessage {
  return paged("สต๊อกสินค้า", "#1B5E20", items, (item) => stockBlock(item, showQuantity));
}
