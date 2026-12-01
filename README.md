# ระบบลงทะเบียนเพื่อดูปฏิทินกิจกรรม วิทยาลัยเทคนิคนางรอง

เว็บแอปพลิเคชันสำหรับให้นักเรียน นักศึกษา และบุคลากร **สมัครสมาชิกและเข้าสู่ระบบ** ก่อน จึงจะดูปฏิทินกิจกรรม รายละเอียดงาน และสถานะการจัดกิจกรรมของวิทยาลัยได้

## คุณสมบัติ

- หน้าสมัครสมาชิก (`register.html`) และหน้าเข้าสู่ระบบ (`index.html`) แยกกัน มีปุ่มแสดง/ซ่อนรหัสผ่าน
- ผู้ที่ยังไม่เข้าสู่ระบบเข้า `calendar.html` ไม่ได้ และฐานข้อมูลป้องกันด้วย Row Level Security (RLS) อีกชั้น
- ปฏิทินรายเดือน แสดงกิจกรรมหลายวัน คลิกดูรายละเอียดได้ พร้อมการ์ดสรุปจำนวนกิจกรรมตามสถานะ
- สถานะกิจกรรม: กำหนดการ / กำลังดำเนินการ / เสร็จสิ้น / ยกเลิก พร้อมตัวกรอง
- ผู้ดูแลระบบ (admin) เพิ่ม แก้ไข ลบกิจกรรมได้ ผู้ใช้ทั่วไปดูได้อย่างเดียว
- แสดงปีเป็น พ.ศ. รองรับมือถือ

## เทคโนโลยี

HTML, CSS, JavaScript (ES Modules), [Supabase](https://supabase.com) (Auth + PostgreSQL), Vite

## โครงสร้างโครงงาน

```
nrc-activity-calendar/
├── index.html        # หน้าเข้าสู่ระบบ
├── register.html     # หน้าสมัครสมาชิก
├── calendar.html     # หน้าปฏิทิน (เฉพาะผู้ที่เข้าสู่ระบบแล้ว)
├── app.js            # เชื่อมต่อ Supabase, สมัคร, ล็อกอิน, ตรวจสิทธิ์, จัดการกิจกรรม
├── style.css         # ตกแต่งทุกหน้า
├── schema.sql        # สร้างตาราง + RLS ใน Supabase
├── vite.config.js    # ตั้งค่า Vite (อ่าน .env และรองรับหลายหน้า)
├── package.json
├── .env              # SUPABASE_URL และ SUPABASE_ANON_KEY (ห้าม push)
├── .env.example      # ตัวอย่างไฟล์ .env (push ได้)
├── .gitignore
└── README.md
```

## วิธีติดตั้ง

### 1) ติดตั้งโปรแกรมที่จำเป็น
- [Node.js](https://nodejs.org) เวอร์ชัน LTS
- [VS Code](https://code.visualstudio.com)

### 2) สร้างโปรเจกต์ Supabase
1. สมัคร/เข้าสู่ระบบที่ https://supabase.com แล้วกด **New Project**
2. ไปที่ **SQL Editor → New query** คัดลอกเนื้อหา `schema.sql` ทั้งหมดไปวาง แล้วกด **Run**
3. ไปที่ **Project Settings → API** คัดลอก `Project URL` และ `anon public key`
4. (ระหว่างทดสอบ) ปิดการยืนยันอีเมลที่ **Authentication → Sign In / Providers → Email → Confirm email**

### 3) ตั้งค่า `.env`
```
SUPABASE_URL=https://xxxxxxxx.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOi...
```
> ใช้เฉพาะ **anon key** เท่านั้น ห้ามใช้ `service_role key` ฝั่งเว็บ ความปลอดภัยของข้อมูลมาจาก RLS ใน `schema.sql`

### 4) รันโปรเจกต์
เปิดโฟลเดอร์ใน VS Code แล้วเปิด Terminal:
```bash
npm install
npm run dev
```
เปิด http://localhost:5173

> Windows: ถ้า PowerShell ขึ้นว่า "running scripts is disabled" ให้ใช้ Command Prompt แทน หรือรัน
> `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned` ใน PowerShell

### 5) ตั้งผู้ดูแลระบบ
สมัครสมาชิกในเว็บก่อน แล้วรันใน SQL Editor:
```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'อีเมลของคุณ');
```
จากนั้นออกจากระบบแล้วเข้าสู่ระบบใหม่ จะเห็นปุ่ม "+ เพิ่มกิจกรรม"

## การนำขึ้น GitHub

```bash
git init
git add .
git commit -m "first commit"
git branch -M main
git remote add origin https://github.com/USERNAME/nrc-activity-calendar.git
git push -u origin main
```
ตรวจสอบว่า `.env` ไม่ถูกอัปโหลด (อยู่ใน `.gitignore` แล้ว)

## การ Deploy (Vercel / Netlify)
- Build command: `npm run build`, Output directory: `dist`
- เพิ่ม Environment Variables `SUPABASE_URL` และ `SUPABASE_ANON_KEY` ในหน้าตั้งค่าของ Vercel/Netlify
- เพิ่ม URL ของเว็บใน Supabase → Authentication → URL Configuration

## ผู้จัดทำ
- ชื่อ-นามสกุล: ................................
- ระดับชั้น/สาขา: ................................
- วิทยาลัยเทคนิคนางรอง
