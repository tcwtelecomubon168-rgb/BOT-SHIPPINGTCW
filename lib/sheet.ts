const CACHE_TTL_MS = 60_000;
const FETCH_TIMEOUT_MS = 3_000;
const WARN_CSV_LENGTH = 30_000;

let cache: { csv: string; fetchedAt: number } | null = null;

// แยก CSV เป็นแถว โดยเก็บข้อความดิบของแต่ละแถวไว้ (รองรับ comma และขึ้นบรรทัดในเครื่องหมายคำพูด)
function parseRows(csv: string): { raw: string; fields: string[] }[] {
  const rows: { raw: string; fields: string[] }[] = [];
  let fields: string[] = [];
  let field = "";
  let start = 0;
  let quoted = false;

  const endRow = (end: number) => {
    fields.push(field);
    rows.push({ raw: csv.slice(start, end), fields });
    fields = [];
    field = "";
  };

  for (let i = 0; i < csv.length; i++) {
    const c = csv[i];
    if (quoted) {
      if (c !== '"') field += c;
      else if (csv[i + 1] === '"') {
        field += '"';
        i++;
      } else quoted = false;
    } else if (c === '"') {
      quoted = true;
    } else if (c === ",") {
      fields.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      endRow(i);
      if (c === "\r" && csv[i + 1] === "\n") i++;
      start = i + 1;
    } else {
      field += c;
    }
  }
  if (start < csv.length) endRow(csv.length);
  return rows;
}

export function filterActiveRows(csv: string): string {
  const [header, ...rows] = parseRows(csv.replace(/^﻿/, ""));
  if (!header) return "";

  const activeIndex = header.fields.findIndex((f) => f.trim().toLowerCase() === "active");
  const kept = rows.filter(
    (row) =>
      row.fields.some((f) => f.trim() !== "") &&
      row.fields[activeIndex]?.trim().toUpperCase() !== "FALSE",
  );
  return [header, ...kept].map((row) => row.raw).join("\n");
}

async function fetchCsv(): Promise<string> {
  const url = process.env.SHEET_CSV_URL;
  if (!url) throw new Error("SHEET_CSV_URL is not set");

  const res = await fetch(url, {
    cache: "no-store",
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`Sheet responded with status ${res.status}`);
  // ลิงก์ที่ยังไม่ได้ Publish to web จะได้หน้าเว็บ HTML พร้อมสถานะ 200
  if (res.headers.get("content-type")?.includes("text/html")) {
    throw new Error("Sheet returned HTML instead of CSV");
  }

  const csv = filterActiveRows(await res.text());
  if (!csv) throw new Error("Sheet CSV is empty");
  if (csv.length > WARN_CSV_LENGTH) {
    console.warn(JSON.stringify({ tag: "sheet", warn: "csv_too_long", length: csv.length }));
  }
  return csv;
}

export async function getFaqCsv(): Promise<string> {
  if (cache && Date.now() - cache.fetchedAt < CACHE_TTL_MS) return cache.csv;

  try {
    const csv = await fetchCsv();
    cache = { csv, fetchedAt: Date.now() };
    return csv;
  } catch (error) {
    if (!cache) throw error;
    console.warn(
      JSON.stringify({
        tag: "sheet",
        warn: "using_stale_cache",
        error: error instanceof Error ? error.name : "unknown",
        ageMs: Date.now() - cache.fetchedAt,
      }),
    );
    return cache.csv;
  }
}
