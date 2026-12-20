import type { ReactNode } from 'react';

/** template ถูกสร้างใหม่ทุกครั้งที่เปลี่ยนหน้า animation จึงเล่นซ้ำเอง */
export default function Template({ children }: { children: ReactNode }) {
  return <div className="sf-page-in">{children}</div>;
}
