// การ์ด (LINE Flex Message) สำหรับราคาและสต๊อก
import type { messagingApi } from "@line/bot-sdk";
import type { PriceItem, StockItem } from "./catalog";

const MAX_PRICE_ITEMS = 15;
const MAX_STOCK_ITEMS = 10; // แต่ละรุ่นสูงหลายบรรทัดเพราะแยกคลัง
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

function quantityRow(
  label: string,
  quantity: number,
  style: { size: "sm" | "xs"; weight: "bold" | "regular"; color: string },
): Component {
  const inStock = quantity > 0;
  return {
    type: "box",
    layout: "horizontal",
    contents: [
      { type: "text", text: label, size: style.size, color: style.color, flex: 3 },
      {
        type: "text",
        text: inStock ? `${quantity.toLocaleString("en-US")} เครื่อง` : "ไม่มี",
        size: style.size,
        weight: style.weight,
        color: inStock ? "#2E7D32" : "#C62828",
        align: "end",
        flex: 2,
      },
    ],
  };
}

function stockBlock(item: StockItem): Component {
  return {
    type: "box",
    layout: "vertical",
    spacing: "xs",
    contents: [
      { type: "text", text: item.name, size: "sm", weight: "bold", color: DARK, wrap: true },
      ...item.warehouses.map((w) =>
        quantityRow(`คลัง ${w.name}`, w.quantity, { size: "xs", weight: "regular", color: GREY }),
      ),
      quantityRow("รวม", item.quantity, { size: "sm", weight: "bold", color: DARK }),
    ],
  };
}

function card<T extends { name: string }>(
  title: string,
  color: string,
  items: T[],
  limit: number,
  block: (item: T) => Component,
): messagingApi.FlexMessage {
  const shown = items.slice(0, limit);
  const body: Component[] = shown.flatMap((item, i) =>
    i === 0 ? [block(item)] : [{ type: "separator" } as Component, block(item)],
  );
  const rest = items.length - shown.length;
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

  // altText คือข้อความที่เห็นในแจ้งเตือนและรายการแชต
  const altText = `${title}: ${shown.map((item) => item.name).join(", ")}`.slice(0, ALT_TEXT_LIMIT);

  return {
    type: "flex",
    altText,
    contents: {
      type: "bubble",
      size: "mega",
      header: {
        type: "box",
        layout: "vertical",
        backgroundColor: color,
        paddingAll: "lg",
        contents: [
          { type: "text", text: title, color: "#FFFFFF", weight: "bold", size: "lg" },
          { type: "text", text: "TCW", color: "#FFFFFF", size: "xs" },
        ],
      },
      body: { type: "box", layout: "vertical", spacing: "md", contents: body },
    },
  };
}

export function priceCard(items: PriceItem[]): messagingApi.FlexMessage {
  return card("ราคา (รวม VAT)", "#0D47A1", items, MAX_PRICE_ITEMS, priceBlock);
}

export function stockCard(items: StockItem[]): messagingApi.FlexMessage {
  return card("จำนวนสต๊อก", "#1B5E20", items, MAX_STOCK_ITEMS, stockBlock);
}
