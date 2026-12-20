/** รับเฉพาะ path ภายในเว็บ กันการพาผู้ใช้ออกไปเว็บอื่นหลังเข้าสู่ระบบ */
export function safeNext(next: unknown, fallback = '/dashboard') {
  if (typeof next !== 'string' || !next.startsWith('/') || !URL.canParse(next, 'http://internal')) return fallback;
  const url = new URL(next, 'http://internal');
  return url.origin === 'http://internal' && !url.pathname.startsWith('//') ? url.pathname + url.search : fallback;
}
