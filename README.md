# BOT-SHIPPINGTCW

LINE Bot "น้องแอดมิน TCW" ตอบคำถามลูกค้าจาก FAQ ใน Google Sheet ด้วย Gemini

- Next.js 14 (App Router) + TypeScript บน Vercel
- Webhook: `POST /api/line-webhook`
- ตอนนี้เปิดโหมดตอบเฉพาะคำทักทาย (`GREETING_ONLY` ใน `lib/greeting.ts`) ข้อความอื่นบอทจะไม่ตอบ

## Environment variables

ดูชื่อตัวแปรใน `.env.example` ตั้งค่าใน Vercel → Settings → Environment Variables
ถ้ารันในเครื่องให้คัดลอกเป็น `.env.local` (ห้าม commit)

## Google Sheet (FAQ)

แท็บเดียว แถวแรกเป็นหัวคอลัมน์ `category,question,answer,active`
Publish to web เป็น CSV แล้วใส่ URL ใน `SHEET_CSV_URL` แถวที่ `active` เป็น `FALSE` จะไม่ถูกส่งให้ AI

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
