// โหมดตอบเฉพาะคำทักทาย: ข้อความอื่นบอทจะเงียบ และไม่เรียก Sheet / Gemini
// ตั้งเป็น false เมื่อต้องการให้ AI กลับมาตอบคำถาม
export const GREETING_ONLY: boolean = true;

export function isGreeting(text: string): boolean {
  return /^\s*(สวัสดี|หวัดดี)/.test(text);
}
