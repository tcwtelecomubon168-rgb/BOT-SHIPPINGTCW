import { tokenize } from "./search";
import { getTabCsv, parseRows } from "./sheet";

// gid ของแต่ละแท็บใน Google Sheet ที่ Publish to web
export const PRICE_GID = "620066149"; // ใบราคาส่ง
export const STOCK_GIDS = ["1263849078", "791607651", "969677943"]; // สต๊อกแต่ละคลัง

export type PriceItem = { name: string; wholesale: string; retail: string; tokens: Set<string> };
export type StockItem = {
  name: string;
  quantity: number; // รวมทุกคลัง
  warehouses: { name: string; quantity: number }[];
  tokens: Set<string>;
};

const clean = (value: string | undefined) => (value ?? "").replace(/\s+/g, " ").trim();

// ใบราคาไม่ได้ระบุยี่ห้อทุกแถว จึงเดาจากชื่อรุ่น
function guessBrand(name: string): string {
  const n = name.toLowerCase();
  if (n.startsWith("galaxy")) return "samsung galaxy";
  if (/^(redmi|xiaomi)/.test(n)) return "xiaomi";
  if (/^(reno|find|a[67](?!\d))/.test(n)) return "oppo";
  if (/^(v\d|x\d{3})/.test(n)) return "vivo";
  return "";
}

// รุ่นปุ่มกด: ชีทไม่ได้บอกประเภท จึงดูจากชื่อรุ่น (จอ 2.4"/2.8" หรือซีรีส์ปุ่มกด)
const KEYPAD = /^(?:hmd (?:105|asha)|nokia (?:nokia )?\d{3,4}(?!\d)|twz mu?\d|benco g\d)|2\.[48]"/i;

/** คำที่ใช้ค้นสินค้า รุ่นปุ่มกดจะได้คำว่า keypad เพิ่ม */
function itemTokens(name: string, brand = ""): Set<string> {
  const tokens = new Set(tokenize(`${brand} ${name}`));
  if (KEYPAD.test(name)) tokens.add("keypad");
  return tokens;
}

export function parsePrices(csv: string): PriceItem[] {
  const rows = parseRows(csv).map((row) => row.fields.map(clean));
  const headerAt = rows.findIndex((r) => r.includes("ชื่อสินค้า"));
  const header = rows[headerAt] ?? [];
  const nameAt = header.indexOf("ชื่อสินค้า");
  const brandAt = header.indexOf("ยี่ห้อ");
  const wholesaleAt = header.findIndex((h) => h.startsWith("ราคาส่ง"));
  const retailAt = header.findIndex((h) => h.startsWith("ราคาปลีก"));
  if (headerAt < 0 || wholesaleAt < 0 || retailAt < 0) {
    throw new Error("Price tab header not found");
  }

  return rows.slice(headerAt + 1).flatMap((r) => {
    const name = r[nameAt];
    const wholesale = r[wholesaleAt];
    const retail = r[retailAt];
    if (!name || !wholesale || !retail) return [];
    const brand = r[brandAt] || guessBrand(name);
    return [{ name, wholesale, retail, tokens: itemTokens(name, brand) }];
  });
}

/** รวมสินค้าชื่อเดียวกันจากทุกคลัง พร้อมเก็บจำนวนแยกรายคลัง */
export function parseStock(csvs: string[]): StockItem[] {
  const items = new Map<string, { name: string; counts: Map<string, number> }>();
  const warehouses = new Set<string>(); // เรียงตามลำดับแท็บ

  for (const csv of csvs) {
    const [header, ...rows] = parseRows(csv).map((row) => row.fields.map(clean));
    const warehouseAt = header?.indexOf("คลัง") ?? -1;
    const nameAt = header?.indexOf("ชื่อสินค้า") ?? -1;
    const quantityAt = header?.indexOf("ผลรวม") ?? -1;
    if (warehouseAt < 0 || nameAt < 0 || quantityAt < 0) {
      throw new Error("Stock tab header not found");
    }

    for (const r of rows) {
      const warehouse = r[warehouseAt]?.replace(/^คลัง\s*/, "");
      const name = r[nameAt];
      const quantity = Number(r[quantityAt]?.replace(/,/g, "") || NaN);
      if (!warehouse || !name || !Number.isFinite(quantity)) continue;

      warehouses.add(warehouse);
      const key = name.toLowerCase();
      const item = items.get(key) ?? { name, counts: new Map<string, number>() };
      item.counts.set(warehouse, (item.counts.get(warehouse) ?? 0) + quantity);
      items.set(key, item);
    }
  }

  return [...items.values()].map(({ name, counts }) => ({
    name,
    quantity: [...counts.values()].reduce((sum, n) => sum + n, 0),
    warehouses: [...warehouses].map((w) => ({ name: w, quantity: counts.get(w) ?? 0 })),
    tokens: itemTokens(name),
  }));
}

export async function getPrices(): Promise<PriceItem[]> {
  return parsePrices(await getTabCsv(PRICE_GID));
}

export async function getStock(): Promise<StockItem[]> {
  return parseStock(await Promise.all(STOCK_GIDS.map(getTabCsv)));
}
