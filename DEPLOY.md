# คู่มือเชื่อมต่อ Supabase + Deploy ขึ้น Vercel (ทำตาม 3 ขั้นจบ!)

## ขั้นที่ 1: สร้างฐานข้อมูลบน Supabase (ฟรี)
1. สมัคร/ล็อกอินที่ [https://supabase.com](https://supabase.com) แล้วกด **New Project**
2. เข้าเมนู **SQL Editor** (ด้านซ้าย) → กด **New query**
3. เปิดไฟล์ `supabase/schema.sql` ในโปรเจกต์นี้ คัดลอกโค้ด SQL ทั้งหมดไปวาง แล้วกด **Run**
   - ระบบจะสร้างตาราง `trees`, `wishes`, `donations`, เปิด RLS, เปิด Realtime, สร้าง Storage Bucket `backgrounds` และใส่คำอธิษฐานเริ่มต้นให้ครบอัตโนมัติ
4. ไปที่ **Project Settings → API** แล้วคัดลอกค่า 2 ตัวนี้เก็บไว้:
   - `Project URL` → ใช้เป็น `VITE_SUPABASE_URL`
   - `anon public key` → ใช้เป็น `VITE_SUPABASE_ANON_KEY`

## ขั้นที่ 2: ทดสอบเชื่อมต่อในเครื่อง (Local)
1. สร้างไฟล์ `.env` ที่รูทโปรเจกต์ (คัดลอกจาก `.env.example`):
   ```env
   VITE_SUPABASE_URL=https://xxxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
   ```
2. รัน `npm run dev` → เปิดแถบรายการคำอธิษฐานด้านขวา จะเห็นป้าย **☁ Online Realtime** (ถ้ามีคนห้อยของขวัญจากอีกเครื่อง จะเด้งขึ้นต้นสดๆ ทันที และลิงก์แชร์ต้นส่วนตัวจะเป็นแบบสั้น `?tree=t-xxxx`)

## ขั้นที่ 3: Deploy ออนไลน์บน Vercel (ฟรี)
1. Push โค้ดขึ้น GitHub Repository (ไฟล์ `.env` ถูกกันไว้ใน `.gitignore` แล้ว ปลอดภัยไม่หลุด)
2. เข้า [https://vercel.com](https://vercel.com) → กด **Add New → Project** → เลือก Repository นี้
3. ในหัวข้อ **Environment Variables** ให้เพิ่ม 2 ค่าเดิม:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. กด **Deploy** รอประมาณ 1 นาที จะได้ลิงก์ HTTPS พร้อมแชร์ลง IG Story / LINE (มีรูปปก `og-cover.jpg` แสดงอัตโนมัติ!)
