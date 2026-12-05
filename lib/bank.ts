// การ์ดช่องทางการโอนเงิน
import type { messagingApi } from "@line/bot-sdk";

const ACCOUNT = {
  bank: "ธนาคารไทยพาณิชย์",
  number: "530-2-82190-8",
  name: "บริษัท ทีซีดับบลิวเทเลคอม จำกัด",
};
const GREEN = "#1B7F3B";

// ถามหาบัญชีเพื่อโอน ข้อความแจ้งว่าโอนแล้วไม่นับ
const ASKS_ACCOUNT =
  /เลข(ที่)?\s*(บัญชี|บช)|ขอ\s*(บัญชี|บช)|(บัญชี|บช\.?)\s*(อะไร|ไหน)|โอน(เงิน)?(เข้า|ที่|ทาง)?\s*(ไหน|ยังไง|อย่างไร)|ช่องทาง(การ)?(โอน|ชำระ)/;

export function asksAccount(text: string): boolean {
  return ASKS_ACCOUNT.test(text);
}

export function bankCard(): messagingApi.FlexMessage {
  return {
    type: "flex",
    altText: `ช่องทางการโอนเงิน: ${ACCOUNT.bank} ${ACCOUNT.number} ${ACCOUNT.name}`,
    contents: {
      type: "bubble",
      size: "mega",
      header: {
        type: "box",
        layout: "vertical",
        backgroundColor: GREEN,
        paddingAll: "lg",
        contents: [
          { type: "text", text: "ช่องทางการโอนเงิน", color: "#FFFFFF", weight: "bold", size: "lg" },
        ],
      },
      body: {
        type: "box",
        layout: "vertical",
        spacing: "sm",
        contents: [
          { type: "text", text: ACCOUNT.bank, size: "md", weight: "bold", color: "#222222" },
          {
            type: "text",
            text: ACCOUNT.number,
            size: "xxl",
            weight: "bold",
            color: GREEN,
            align: "center",
            margin: "md",
          },
          { type: "text", text: "ชื่อบัญชี", size: "sm", color: "#888888", margin: "md" },
          { type: "text", text: ACCOUNT.name, size: "md", color: "#222222", wrap: true },
        ],
      },
      footer: {
        type: "box",
        layout: "vertical",
        contents: [
          {
            type: "button",
            style: "primary",
            color: GREEN,
            height: "sm",
            action: {
              type: "clipboard",
              label: "คัดลอกเลขบัญชี",
              // คัดลอกเฉพาะตัวเลข เพื่อวางในแอปธนาคารได้ทันที
              clipboardText: ACCOUNT.number.replace(/-/g, ""),
            },
          },
        ],
      },
    },
  };
}
