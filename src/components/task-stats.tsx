import { longDate, shortDate } from '@/lib/date';
import type { taskStats } from '@/lib/study';

/** ตัวเลขการส่งงานและจำนวนงานต่อสัปดาห์ แท่งสีเข้มคือสัปดาห์นี้ */
export function TaskStats({ stats }: { stats: ReturnType<typeof taskStats> }) {
  const max = Math.max(1, ...stats.weeks.map((w) => w.count));
  return (
    <div className="grid gap-5">
      <dl className="grid grid-cols-3 gap-3">
        {[['เสร็จแล้ว', `${stats.percent}%`], ['ตรงเวลา', stats.onTime], ['ล่าช้า', stats.late]].map(([label, value]) => (
          <div key={label}><dt className="text-[13px] text-ink-muted">{label}</dt><dd className="font-mono text-xl font-semibold">{value}</dd></div>
        ))}
      </dl>
      <div>
        <h3 className="text-sm font-medium">งานครบกำหนดในแต่ละสัปดาห์</h3>
        <ol className="mt-2 grid grid-cols-6 gap-2">
          {stats.weeks.map((w) => (
            <li key={w.start} className="grid gap-1 text-center">
              <span className="sr-only">สัปดาห์ที่เริ่ม {longDate(w.start)} มี {w.count} งาน</span>
              <span className="flex h-24 flex-col justify-end" aria-hidden>
                <span className="font-mono text-[13px]">{w.count}</span>
                <span className="rounded-t bg-brand" style={{ height: `${Math.max(2, (w.count / max) * 72)}px`, opacity: w.current ? 1 : 0.4 }} />
              </span>
              <span className={`text-[11px] leading-4 ${w.current ? 'font-semibold' : 'text-ink-muted'}`} aria-hidden>{w.current ? 'สัปดาห์นี้' : shortDate(w.start)}</span>
            </li>
          ))}
        </ol>
      </div>
      {stats.busiest && <p className="text-sm text-ink-muted">วันที่งานแน่นที่สุด {shortDate(stats.busiest.date)} มี {stats.busiest.count} งาน</p>}
    </div>
  );
}
