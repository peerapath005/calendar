import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  // ให้ Vite อ่านตัวแปรที่ขึ้นต้นด้วย SUPABASE_ จากไฟล์ .env
  // ใช้เฉพาะ anon key เท่านั้น ห้ามใส่ service_role key
  envPrefix: 'SUPABASE_',
  build: {
    rollupOptions: {
      input: {
        index: resolve(__dirname, 'index.html'),
        register: resolve(__dirname, 'register.html'),
        calendar: resolve(__dirname, 'calendar.html'),
      },
    },
  },
});
