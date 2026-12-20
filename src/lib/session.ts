'use client';

import { useSyncExternalStore } from 'react';

/** สถานะเข้าสู่ระบบจำลอง เก็บแค่ว่าเข้าแล้ว ไม่เก็บอีเมลหรือรหัสผ่าน แทนด้วย Supabase Auth เมื่อเชื่อมหลังบ้าน */
const KEY = 'studyflow-demo-session';
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

export function signIn(remember: boolean) {
  (remember ? localStorage : sessionStorage).setItem(KEY, '1');
  notify();
}
export function signOut() {
  localStorage.removeItem(KEY);
  sessionStorage.removeItem(KEY);
  notify();
}
export const isSignedIn = () => Boolean(localStorage.getItem(KEY) ?? sessionStorage.getItem(KEY));

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
/** ฝั่งเซิร์ฟเวอร์ถือว่าเข้าแล้ว แถบผู้เยี่ยมชมจึงไม่กะพริบให้สมาชิกเห็น */
export const useSignedIn = () => useSyncExternalStore(subscribe, isSignedIn, () => true);

/** รับเฉพาะเส้นทางในเว็บนี้ กันการพาไปเว็บอื่นผ่าน ?next= */
export const safeNext = (next: unknown) =>
  typeof next === 'string' && /^\/(?![/\\])[\w/-]*$/.test(next) ? next : '/dashboard';
