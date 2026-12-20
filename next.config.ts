import type { NextConfig } from 'next';

const config: NextConfig = {
  // โปรเจกต์อยู่ใน repo ที่มีหลายแอป จึงระบุ root ให้ชัด
  turbopack: { root: __dirname },
  // ให้เปิด dev server ผ่านลิงก์ชั่วคราวของ Cloudflare ได้ ไม่มีผลกับ production
  allowedDevOrigins: ['*.trycloudflare.com'],
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ];
  },
};

export default config;
