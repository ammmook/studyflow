'use client';

import { useEffect, useLayoutEffect, useRef, useState, type TouchEvent } from 'react';
import { finishTutorial } from '@/actions/account';
import { useApp } from '@/components/app-provider';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Icon, type IconName } from '@/components/ui/icon';
import { Scene, type SceneName } from '@/components/ui/illustration';
import { usePathname, useRouter } from 'next/navigation';

export const TOUR_EVENT = 'sf:tour';

type Step = { path: string; title: string; text: string };
/** จอกว้าง: พาไปทีละหน้าแล้วไฮไลต์ส่วนสำคัญ (target = รายการ data-tour ที่ลองหาตามลำดับ) */
const DESKTOP: (Step & { target: string[] })[] = [
  { path: '/dashboard', target: ['stats'], title: 'ภาพรวมวันนี้', text: 'การ์ดสรุปงานเลยกำหนด ใกล้ครบกำหนด และที่ส่งแล้ว กดที่การ์ดเพื่อไปดูรายการ' },
  { path: '/dashboard', target: ['term'], title: 'เริ่มที่ภาคเรียน', text: 'เลือกหรือเพิ่มภาคเรียนที่นี่ รายวิชา คาบเรียน และงานทั้งหมดจะอยู่ในภาคเรียนที่เลือก' },
  { path: '/courses', target: ['page'], title: 'หน้ารายวิชา', text: 'เพิ่มวิชาที่ลงเรียน ใส่อาจารย์ เป้าหมายเกรด และเลือกสีประจำวิชาไว้ดูง่ายในตารางและปฏิทิน' },
  { path: '/schedule', target: ['arrange', 'page'], title: 'หน้าตารางเรียน', text: 'กด “เพิ่มคาบเรียน” แล้วลากวิชามาวางในตาราง ลากเพื่อย้าย หรือลากขอบขวาเพื่อปรับเวลา' },
  { path: '/tasks', target: ['page'], title: 'หน้างานที่ต้องส่ง', text: 'จดงานพร้อมกำหนดส่ง กรองตามวิชาได้ และติ๊กเมื่อทำเสร็จ งานที่ใกล้ครบกำหนดจะขึ้นก่อน' },
  { path: '/tasks', target: ['add'], title: 'เพิ่มได้จากปุ่มนี้', text: 'งาน สอบ นัดหมาย และเวลาอ่านหนังสือ เพิ่มได้จากทุกหน้า' },
  { path: '/calendar', target: ['page'], title: 'หน้าปฏิทิน', text: 'ดูคาบเรียน งาน และสอบรวมกัน สลับมุมมองเดือน สัปดาห์ หรือวันได้' },
  { path: '/notifications', target: ['page'], title: 'หน้าการแจ้งเตือน', text: 'งานที่ใกล้ครบกำหนดหรือเลยกำหนดจะแจ้งไว้ที่นี่ และส่งอีเมลเตือนให้ด้วย' },
  { path: '/settings', target: ['page'], title: 'หน้าตั้งค่า', text: 'ตั้งวันที่ให้เตือนทางอีเมล เปลี่ยนชื่อและรูปโปรไฟล์ และกลับมาดูแนะนำนี้ซ้ำได้ที่นี่' },
];
/** จอแคบ: แผ่นสไลด์ด้านล่าง พาหน้าที่พูดถึงขึ้นอยู่ด้านหลัง ปัดซ้าย-ขวาหรือกดปุ่ม */
const MOBILE: (Step & { scene?: SceneName; icon?: IconName })[] = [
  { path: '/dashboard', scene: 'desk', title: 'ยินดีต้อนรับสู่ StudyFlow', text: 'วางแผนเรียน งาน และสอบไว้ที่เดียว หน้าหลักสรุปงานเลยกำหนดและที่ใกล้ครบกำหนดให้ทันที' },
  { path: '/courses', scene: 'courses', title: 'เริ่มจากเพิ่มรายวิชา', text: 'แตะปุ่ม + ตรงกลางด้านล่าง แล้วเลือก “รายวิชา” ใส่วิชาที่ลงเรียนพร้อมสีประจำวิชา' },
  { path: '/schedule', scene: 'schedule', title: 'จัดตารางเรียน', text: 'ที่หน้านี้แตะ “เพิ่มคาบเรียน” แตะวิชา แล้วแตะช่องเวลาในตาราง ตารางเดียวกันเข้าถึงได้จากไอคอนนาฬิกาด้านบน' },
  { path: '/tasks', icon: 'tasks', title: 'จดงานที่ต้องส่ง', text: 'แตะ + เลือก “งาน” ใส่กำหนดส่ง งานที่ใกล้ครบกำหนดจะขึ้นก่อน ติ๊กเมื่อทำเสร็จ' },
  { path: '/calendar', icon: 'calendar', title: 'ดูทั้งหมดในปฏิทิน', text: 'คาบเรียน งาน และสอบอยู่รวมกัน สลับมุมมองเดือน สัปดาห์ หรือวันได้' },
  { path: '/settings', scene: 'notifications', title: 'ตั้งเตือนไม่ให้พลาด', text: 'เลือกวันที่ให้เตือนทางอีเมลได้ในตั้งค่า และกลับมาดูแนะนำนี้ซ้ำได้ที่เดียวกัน' },
];

/** หาองค์ประกอบแรกที่มองเห็นตามลำดับ data-tour */
const find = (targets: string[]) => {
  for (const t of targets) {
    const el = document.querySelector<HTMLElement>(`[data-tour="${t}"]`);
    if (el && el.offsetParent !== null) return el;
  }
  return null;
};

/** ทัวร์แนะนำการใช้งานครั้งแรก (จอกว้าง = ไฮไลต์เมนูจริง, มือถือ = แผ่นสไลด์) เปิดซ้ำได้จากตั้งค่า */
export function Tutorial() {
  const { data, guest } = useApp();
  const doneNow = useRef(false); // บันทึกแล้วในหน้านี้ ไม่ต้องรอโหลดโปรไฟล์ใหม่
  const done = data.profile.tutorial_done || doneNow.current;
  const router = useRouter();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [wide, setWide] = useState(false);
  const [i, setI] = useState(0);
  const origin = useRef('/dashboard');
  const pathRef = useRef(path);
  pathRef.current = path;

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 960px)');
    const sync = () => setWide(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    const replay = () => { origin.current = pathRef.current; setI(0); setOpen(true); };
    window.addEventListener(TOUR_EVENT, replay);
    if (!guest && !done) replay();
    return () => { mq.removeEventListener('change', sync); window.removeEventListener(TOUR_EVENT, replay); };
    // done อ่านครั้งเดียวตอนเปิดหน้า ไม่ต้องรีสตาร์ตเมื่อเปลี่ยนค่า
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guest]);

  const steps = wide ? DESKTOP : MOBILE;
  const step = steps[Math.min(i, steps.length - 1)];
  // พาไปหน้าของขั้นนั้น
  useEffect(() => { if (open && path !== step.path) router.push(step.path); }, [open, step.path, path, router]);

  if (!open) return null;
  const close = () => {
    if (!done) void finishTutorial();
    doneNow.current = true;
    setOpen(false);
    if (pathRef.current !== origin.current) router.push(origin.current);
  };
  return wide
    ? <Spotlight step={DESKTOP[Math.min(i, DESKTOP.length - 1)]} i={i} total={DESKTOP.length} setI={setI} close={close} />
    : <Sheet i={i} setI={setI} close={close} />;
}

function Controls({ i, last, setI, close }: { i: number; last: number; setI: (n: number) => void; close: () => void }) {
  return (
    <div className="flex items-center gap-2">
      <Button variant="ghost" size="sm" className="mr-auto" onClick={close}>ข้าม</Button>
      {i > 0 && <Button variant="secondary" size="sm" onClick={() => setI(i - 1)}>ย้อนกลับ</Button>}
      <Button size="sm" autoFocus onClick={() => (i === last ? close() : setI(i + 1))}>{i === last ? 'เริ่มใช้งาน' : 'ถัดไป'}</Button>
    </div>
  );
}

function Spotlight({ step, i, total, setI, close }: { step: (typeof DESKTOP)[number]; i: number; total: number; setI: (n: number) => void; close: () => void }) {
  const path = usePathname();
  const [rect, setRect] = useState<DOMRect | null>(null);
  const prev = useRef(step.path);

  // รอให้หน้าใหม่โหลดแล้วค่อยวัดตำแหน่ง ถ้าไม่เจอใน 1.5 วินาทีให้ข้ามขั้นนั้น (เช่นผู้ใช้ใหม่ที่ยังไม่มีข้อมูล)
  // ขั้นในหน้าเดียวกันวัดทันที วงไฮไลต์จึงเลื่อนไปหาจุดใหม่ได้
  useLayoutEffect(() => {
    if (prev.current !== step.path) { prev.current = step.path; setRect(null); }
    if (path !== step.path) return;
    let tries = 0;
    const measure = () => setRect(find(step.target)?.getBoundingClientRect() ?? null);
    window.addEventListener('resize', measure);
    let poll: ReturnType<typeof setInterval> | undefined;
    if (find(step.target)) measure();
    else poll = setInterval(() => {
      if (find(step.target)) { clearInterval(poll); measure(); }
      else if (++tries > 15) { clearInterval(poll); i === total - 1 ? close() : setI(i + 1); }
    }, 100);
    return () => { clearInterval(poll); window.removeEventListener('resize', measure); };
    // close/setI เปลี่ยนทุกรอบเรนเดอร์ ไม่ต้องรีสตาร์ตการรอ
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, path, i]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });
  // ขั้นที่ยังไม่พร้อม (กำลังเปลี่ยนหน้า) ให้แค่บังหน้าจอไว้
  if (!rect || path !== step.path) return <div className="fixed inset-0 z-50" aria-hidden />;

  const pad = 6, w = 320;
  const side = rect.right < 300; // เมนูซ้าย: ป๊อปอัปอยู่ขวา ที่อื่น: อยู่ใต้ส่วนที่ไฮไลต์
  const left = side ? rect.right + 16 : Math.min(Math.max(12, rect.left + rect.width / 2 - w / 2), window.innerWidth - w - 12);
  const top = side ? Math.min(Math.max(12, rect.top - 8), window.innerHeight - 220) : Math.min(rect.bottom + pad + 12, window.innerHeight - 220);
  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0" aria-hidden />
      <div className="sf-tour-spot" aria-hidden style={{ left: rect.left - pad, top: rect.top - pad, width: rect.width + pad * 2, height: rect.height + pad * 2 }} />
      <div role="dialog" aria-label="แนะนำการใช้งาน" className="sf-tour-pop" style={{ left, top, width: w }}>
        <p className="text-xs text-ink-muted" aria-hidden>{i + 1} จาก {total}</p>
        <h2 className="text-base font-semibold">{step.title}</h2>
        <p className="text-sm text-ink-muted">{step.text}</p>
        <Controls i={i} last={total - 1} setI={setI} close={close} />
      </div>
    </div>
  );
}

function Sheet({ i, setI, close }: { i: number; setI: (n: number) => void; close: () => void }) {
  const s = MOBILE[i];
  const x = useRef(0);
  const swipe = (e: TouchEvent) => {
    const dx = e.changedTouches[0].clientX - x.current;
    if (Math.abs(dx) > 50) setI(Math.max(0, Math.min(MOBILE.length - 1, i + (dx < 0 ? 1 : -1))));
  };
  return (
    <Dialog open onClose={close} title={s.title}>
      <div className="grid gap-3" onTouchStart={(e) => { x.current = e.touches[0].clientX; }} onTouchEnd={swipe}>
        {s.scene
          ? <Scene name={s.scene} className="mx-auto h-auto w-full max-w-[260px] rounded-xl" />
          : <span className="sf-empty-icon mx-auto"><Icon name={s.icon!} size={26} /></span>}
        <p className="text-sm text-ink-muted" aria-live="polite">{s.text}</p>
        <div className="flex justify-center gap-1.5" aria-hidden>
          {MOBILE.map((_, n) => <span key={n} className="h-1.5 rounded-full bg-brand transition-all" style={{ width: n === i ? 20 : 6, opacity: n === i ? 1 : 0.25 }} />)}
        </div>
        <Controls i={i} last={MOBILE.length - 1} setI={setI} close={close} />
      </div>
    </Dialog>
  );
}
