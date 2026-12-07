# BOT-SHIPPINGTCW

LINE Bot "น้องแอดมิน TCW" ตอบคำถามลูกค้าจาก FAQ ใน Google Sheet ด้วย Gemini

- Next.js 14 (App Router) + TypeScript บน Vercel
- Webhook: `POST /api/line-webhook`
- ตอนนี้บอทค้นราคาและสต๊อกจากชีทด้วยโค้ด (`lib/reply.ts`) ไม่ได้เรียก Gemini

## Environment variables

ดูชื่อตัวแปรใน `.env.example` ตั้งค่าใน Vercel → Settings → Environment Variables
ถ้ารันในเครื่องให้คัดลอกเป็น `.env.local` (ห้าม commit)

## Google Sheet

Publish to web แล้วใส่ลิงก์ CSV ใน `SHEET_CSV_URL` โค้ดจะเลือกแท็บด้วย gid (ดู `lib/catalog.ts`)

- ใบราคาส่ง: ต้องมีหัวคอลัมน์ `ชื่อสินค้า`, `ราคาส่ง ...`, `ราคาปลีก ...` (`ยี่ห้อ` ไม่บังคับ)
- สต๊อกแต่ละคลัง: `คลัง,ชื่อสินค้า,ผลรวม`

| ลูกค้าพิมพ์ | บอท |
|---|---|
| พิมพ์แค่ชื่อรุ่น เช่น "A07" | การ์ดราคาและการ์ดสต๊อก (พิมพ์แค่ยี่ห้อได้การ์ดราคา) |
| ถามราคา + ชื่อรุ่น | การ์ดราคาส่งและราคาปลีกจากใบราคา |
| ถามราคา + ยี่ห้อ เช่น "ราคา OPPO" | การ์ดราคาทุกรุ่นของยี่ห้อ เลื่อนดูได้สูงสุด 60 รุ่น |
| ขอรุ่นตามงบ เช่น "2000-3000", "ไม่เกิน 5000" | การ์ดรุ่นที่ราคาส่งอยู่ในช่วง เรียงจากถูกไปแพง |
| ถามสต๊อก + ชื่อรุ่น | การ์ดบอกว่าแต่ละคลังมีหรือไม่มี (ไม่แสดงจำนวน) |
| ถามต่อโดยไม่บอกรุ่น | ใช้รุ่นที่ถามล่าสุด (จำ 10 นาที ต้องเชื่อม Upstash Redis จึงจะไม่หลุด) ถ้าจำไม่ได้จะถามชื่อรุ่น |
| ขอเลขบัญชี | การ์ดช่องทางการโอนเงิน พร้อมปุ่มคัดลอก (แก้เลขที่ `lib/bank.ts`) |
| ทักทาย | ข้อความทักทาย |
| เรื่องอื่น ผ่อน หรือหารุ่นไม่เจอ | ไม่ตอบ |

`lib/gemini.ts` ยังเก็บไว้แต่ไม่ได้ใช้ในตอนนี้

## คำสั่ง

```bash
npm install
npm run build
npm run test:gemini   # ต้องมี GEMINI_API_KEY
```

## หลัง deploy

1. Vercel → Deployments รอสถานะ Ready
2. LINE Developers Console → Webhook URL = `https://<production-url>/api/line-webhook` → Verify → เปิด Use webhook
3. LINE Official Account Manager → ปิด Auto-reply messages
4. ทักบอทจริง แล้วดู Vercel Logs หาบรรทัด `"tag":"gemini"`
