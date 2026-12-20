'use client';

import { useState, type ReactNode } from 'react';
import { Button, IconButton } from './button';
import { Dialog } from './dialog';

/** ปุ่มไอคอนเดียวแทนแถวตัวกรอง ตัวเลขบอกว่ากำลังกรองอยู่กี่อย่าง */
export function Filters({ count, onClear, children }: { count: number; onClear: () => void; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <span className="relative shrink-0">
        <IconButton icon="filter" label={count ? `ตัวกรอง ใช้อยู่ ${count} อย่าง` : 'ตัวกรอง'} className={count ? 'bg-brand-soft text-brand' : ''} onClick={() => setOpen(true)} />
        {count > 0 && <span aria-hidden className="pointer-events-none absolute -top-0.5 -right-0.5 grid size-[18px] place-items-center rounded-full bg-brand text-[11px] font-semibold text-white">{count}</span>}
      </span>
      <Dialog open={open} onClose={close} title="ตัวกรอง">
        <div className="sf-form mt-3"><div className="sf-form-grid">{children}</div></div>
        <div className="sf-dialog-actions">
          <Button variant="secondary" disabled={!count} onClick={onClear}>ล้าง</Button>
          <Button onClick={close}>ดูผลลัพธ์</Button>
        </div>
      </Dialog>
    </>
  );
}
