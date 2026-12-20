# StudyFlow

เว็บวางแผนการเรียนสำหรับนักศึกษา Next.js + Supabase (Auth และ PostgreSQL) ข้อกำหนดโครงการอยู่ใน `docs/project.md`
ผู้เยี่ยมชมดูข้อมูลตัวอย่างได้ แต่ต้องสมัครหรือเข้าสู่ระบบก่อนแก้ไข ผู้ใช้แต่ละคนเห็นเฉพาะข้อมูลของตัวเอง (RLS)

## เริ่มใช้งาน

```
npm install
cp .env.example .env.local   # ใส่ค่าตามคอมเมนต์ในไฟล์
npm run dev                  # http://localhost:3000
npm test
npm run build
```

ตั้งค่าฐานข้อมูลครั้งแรก: รัน `supabase/migrations/0001_init.sql` ใน Supabase (SQL Editor หรือ `DATABASE_URL`)
แล้วที่ Supabase > Authentication > URL Configuration เพิ่ม `NEXT_PUBLIC_SITE_URL/auth/callback` ใน Redirect URLs

## โครงสร้าง

- `src/app/page.tsx` หน้าแรก, `src/app/(auth)` เข้าสู่ระบบและสมัคร, `src/app/(app)` หน้าหลังเข้าสู่ระบบ
- `src/lib/data.ts` โหลดข้อมูลของผู้ใช้ทั้งภาคเรียนครั้งเดียว (ผู้เยี่ยมชมได้ `src/lib/sample.ts`)
- `src/components/app-provider.tsx` จุดเดียวที่แก้ข้อมูลในหน้าจอ แล้วส่งไปบันทึกผ่าน `src/actions`
- `src/actions` Server Actions: `account.ts` บัญชีและการตั้งค่า, `study.ts` ภาคเรียน รายวิชา ตาราง งาน กิจกรรม
- `src/app/api/reminders` งานส่งอีเมลเตือน Vercel Cron เรียกตาม `vercel.json` ต้องมี `CRON_SECRET`, `GMAIL_USER` และ `GMAIL_APP_PASSWORD` (ส่งผ่าน Gmail SMTP)
- `src/app/api/export` ดาวน์โหลดข้อมูลของผู้ใช้เป็น JSON
- `src/proxy.ts` ต่ออายุ session ของ Supabase
- `supabase/migrations` โครงสร้างฐานข้อมูล ทุกตารางขึ้นต้นด้วย `studyflow_`
