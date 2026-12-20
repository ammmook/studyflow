import Link from 'next/link';
import { connection } from 'next/server';
import { PublicShell } from '@/components/public-shell';
import { Timetable } from '@/components/timetable';
import { toLocal, weekday } from '@/lib/date';
import { sampleData } from '@/lib/sample';
import { PriorityDemo } from './priority-demo';

const STEPS = [
  ['สร้างภาคเรียนและรายวิชา', 'ใส่วันเปิดและวันปิดภาคเรียน แล้วเพิ่มวิชาที่ลงไว้ แต่ละวิชามีสีของตัวเอง'],
  ['ใส่ตารางเรียนครั้งเดียว', 'คาบเรียนแสดงซ้ำทุกสัปดาห์จนจบภาคเรียน ถ้าเวลาชนกันระบบจะบอกก่อนบันทึก'],
  ['เพิ่มงานเมื่อได้รับมา', 'ใส่ชื่องานกับกำหนดส่งก็พอ ที่เหลือ Dashboard จะบอกว่าวันนี้ควรทำอะไร'],
];
const FEATURES = [
  ['ปฏิทินรวม', 'งาน วันสอบ แผนอ่านหนังสือ และนัดหมายอยู่ในหน้าเดียว ลากเพื่อย้ายวันได้'],
  ['งานและงานย่อย', 'แบ่งงานใหญ่เป็นขั้น ดูเปอร์เซ็นต์ความคืบหน้า และปักหมุดงานสำคัญ'],
  ['ตารางเรียน', 'ใส่ครั้งเดียวแสดงทั้งภาคเรียน พร้อมเตือนเมื่อเวลาชนกัน'],
  ['การเตือนในเว็บ', 'เลือกเตือนล่วงหน้าเป็นวันหรือชั่วโมง แยกงาน การสอบ และวันที่งานแน่น'],
  ['สถิติการส่งงาน', 'ดูงานที่ส่งตรงเวลา งานล่าช้า และจำนวนงานในแต่ละสัปดาห์'],
  ['แยกตามภาคเรียน', 'ย้อนดูภาคเรียนเก่า หรือคัดลอกรายวิชามาใช้ต่อได้'],
];
const FAQ = [
  ['ข้อมูลของฉันมีใครเห็นบ้าง', 'มีแค่คุณ แต่ละบัญชีออกแบบให้เห็นเฉพาะข้อมูลของตัวเอง'],
  ['ขึ้นภาคเรียนใหม่แล้วข้อมูลเก่าหายไหม', 'ไม่หาย ข้อมูลแยกตามภาคเรียน สลับกลับไปดูได้จากเมนูภาคเรียนทุกเมื่อ'],
  ['ใช้บนโทรศัพท์ได้ไหม', 'ได้ เปิดผ่านเบราว์เซอร์โดยไม่ต้องติดตั้งแอป ทุกหน้าปรับให้พอดีกับจอ'],
  ['งานที่เลยกำหนดแล้วเป็นอย่างไร', 'ระบบเปลี่ยนป้ายเป็น “เลยกำหนด” และย้ายขึ้นบนสุดของรายการให้เอง'],
];
const H2 = 'text-[26px] leading-9 font-semibold sm:text-[32px] sm:leading-[44px]';

export default async function Home() {
  await connection();
  const data = sampleData();
  const local = toLocal(data.now, data.profile.timezone);
  return (
    <PublicShell>
      <section className="mx-auto max-w-[1120px] px-4 pt-10 pb-14 sm:px-6 sm:pt-16 sm:pb-20">
        <h1 className="text-[30px] leading-[1.4] font-semibold sm:text-[52px] sm:leading-[1.28]">
          {/* ภาษาไทยไม่มีช่องว่างระหว่างคำ จึงกำหนดจุดตัดบรรทัดเอง */}
          <span className="inline-block">เห็นทุกอย่างที่ต้องทำ</span><span className="inline-block">ในที่เดียว</span>
          <br />
          <span className="inline-block">และไม่พลาดทุกกำหนดส่ง</span>
        </h1>
        <p className="mt-4 max-w-[58ch] text-[17px] leading-7 text-ink-muted">
          StudyFlow รวมตารางเรียน งานที่ต้องส่ง วันสอบ และนัดหมายของนักศึกษาไว้ด้วยกัน เปิดมาแล้วรู้ทันทีว่าวันนี้ต้องทำอะไร
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/signup" className="sf-btn sf-btn-primary sf-btn-lg">สมัครสมาชิก</Link>
          <Link href="/dashboard" className="sf-btn sf-btn-secondary sf-btn-lg">ลองดูตัวอย่าง</Link>
        </div>
        <div className="mt-10 sm:mt-14">
          <Timetable slots={data.slots} courses={data.courses} today={weekday(local)} time={local.slice(11)} />
          <p className="mt-3 text-sm text-ink-muted">ตารางตัวอย่าง แถวสีเขียวคือวันนี้</p>
        </div>
      </section>

      <section className="border-y border-line bg-subtle">
        <div className="mx-auto grid max-w-[1120px] gap-8 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[5fr_7fr] lg:gap-14">
          <div>
            <h2 className={H2}>งานไหนก่อน ระบบเรียงให้</h2>
            <p className="mt-3 max-w-[46ch] text-ink-muted">
              งานที่เลยกำหนดขึ้นก่อน ตามด้วยงานใกล้ครบกำหนดและงานสำคัญ คุณแค่เริ่มจากบรรทัดบนสุด ลองติ๊กงานดูได้เลย
            </p>
          </div>
          <PriorityDemo data={data} />
        </div>
      </section>

      <section id="features" className="mx-auto max-w-[1120px] scroll-mt-16 px-4 pt-14 sm:px-6 sm:pt-20">
        <h2 className={H2}>ทำอะไรได้บ้าง</h2>
        <dl className="mt-8 grid gap-x-10 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(([title, body]) => (
            <div key={title} className="border-t border-line pt-4"><dt className="text-[17px] font-semibold">{title}</dt><dd className="mt-1 text-ink-muted">{body}</dd></div>
          ))}
        </dl>
      </section>

      <section id="how" className="mx-auto max-w-[1120px] scroll-mt-16 px-4 py-14 sm:px-6 sm:py-20">
        <h2 className={H2}>เริ่มใช้ใน 3 ขั้น</h2>
        <ol className="mt-8 grid gap-8 md:grid-cols-3">
          {STEPS.map(([title, body], i) => (
            <li key={title} className="flex gap-4 md:block">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-soft font-mono font-semibold text-brand-strong" aria-hidden>{i + 1}</span>
              <div className="md:mt-4"><h3 className="text-[17px] font-semibold">{title}</h3><p className="mt-1 text-ink-muted">{body}</p></div>
            </li>
          ))}
        </ol>
      </section>

      <section id="faq" className="mx-auto grid max-w-[1120px] scroll-mt-16 gap-6 px-4 pb-16 sm:px-6 sm:pb-24 lg:grid-cols-[5fr_7fr] lg:gap-14">
        <h2 className={H2}>คำถามที่พบบ่อย</h2>
        <div className="border-t border-line">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group border-b border-line">
              <summary className="flex min-h-14 list-none items-center justify-between gap-4 py-3 font-medium [&::-webkit-details-marker]:hidden">
                {q}
                <svg className="size-5 shrink-0 text-ink-muted transition-transform group-open:rotate-180" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden><path d="m6 9 6 6 6-6" /></svg>
              </summary>
              <p className="max-w-[62ch] pb-5 text-ink-muted">{a}</p>
            </details>
          ))}
        </div>
      </section>
    </PublicShell>
  );
}
