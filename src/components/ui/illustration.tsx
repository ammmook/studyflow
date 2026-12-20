import { createElement as h, Fragment as F, type ReactNode } from 'react';

/** ภาพประกอบจากดีไซน์ซิสเต็ม ใช้เฉพาะหน้าว่าง ผิดพลาด และสำเร็จ */
const el = (tag: string, attrs: Record<string, unknown>) => h(tag, attrs);
const ART = {
  empty: () => { return h(F, null,
    el('rect', { x: 52, y: 34, width: 96, height: 104, rx: 12, className: 'i-paper' }),
    el('rect', { x: 52, y: 34, width: 96, height: 24, rx: 12, className: 'i-brand' }), el('rect', { x: 52, y: 46, width: 96, height: 12, className: 'i-brand' }),
    el('circle', { cx: 76, cy: 34, r: 5, className: 'i-ink' }), el('circle', { cx: 124, cy: 34, r: 5, className: 'i-ink' }),
    el('rect', { x: 66, y: 72, width: 14, height: 14, rx: 4, className: 'i-soft' }), el('rect', { x: 86, y: 76, width: 46, height: 6, rx: 3, className: 'i-line' }),
    el('rect', { x: 66, y: 96, width: 14, height: 14, rx: 4, className: 'i-soft' }), el('rect', { x: 86, y: 100, width: 34, height: 6, rx: 3, className: 'i-line' }),
    el('circle', { cx: 150, cy: 112, r: 18, className: 'i-accent sf-ill-pop' }), el('path', { d: 'M150 104v16M142 112h16', className: 'i-stroke-ink' })); },
  search: () => { return h(F, null,
    el('rect', { x: 40, y: 48, width: 84, height: 80, rx: 12, className: 'i-paper' }),
    el('rect', { x: 52, y: 62, width: 52, height: 6, rx: 3, className: 'i-line' }), el('rect', { x: 52, y: 76, width: 38, height: 6, rx: 3, className: 'i-line' }), el('rect', { x: 52, y: 90, width: 46, height: 6, rx: 3, className: 'i-line' }),
    el('circle', { cx: 128, cy: 74, r: 26, className: 'i-glass' }), el('circle', { cx: 128, cy: 74, r: 26, className: 'i-stroke-brand' }),
    el('path', { d: 'M147 93l20 20', className: 'i-handle' }),
    el('path', { d: 'M120 70q8-8 16 0', className: 'i-stroke-ink' }), el('circle', { cx: 121, cy: 80, r: 2.5, className: 'i-ink' }), el('circle', { cx: 135, cy: 80, r: 2.5, className: 'i-ink' })); },
  error: () => { return h(F, null,
    el('rect', { x: 44, y: 40, width: 112, height: 84, rx: 12, className: 'i-paper' }),
    el('rect', { x: 44, y: 40, width: 112, height: 18, rx: 12, className: 'i-line-soft' }), el('rect', { x: 44, y: 50, width: 112, height: 8, className: 'i-line-soft' }),
    el('circle', { cx: 56, cy: 49, r: 3, className: 'i-danger' }), el('circle', { cx: 66, cy: 49, r: 3, className: 'i-accent' }),
    el('path', { d: 'M100 70l22 38H78z', className: 'i-danger-soft' }), el('path', { d: 'M100 70l22 38H78z', className: 'i-stroke-danger' }),
    el('path', { d: 'M100 82v12M100 100v1', className: 'i-stroke-danger' }),
    el('path', { d: 'M150 118l12 8M156 110l14 2', className: 'i-stroke-accent sf-ill-pop' })); },
  offline: () => { return h(F, null,
    el('path', { d: 'M64 104a24 24 0 0 1 4-47 32 32 0 0 1 62-6 22 22 0 0 1 6 53z', className: 'i-paper' }),
    el('path', { d: 'M80 88q20-18 40 0M88 98q12-9 24 0', className: 'i-stroke-muted' }), el('circle', { cx: 100, cy: 108, r: 4, className: 'i-muted' }),
    el('path', { d: 'M72 66l56 50', className: 'i-stroke-danger' }),
    el('circle', { cx: 146, cy: 50, r: 6, className: 'i-accent sf-ill-pop' }), el('circle', { cx: 158, cy: 66, r: 3, className: 'i-soft-fill' })); },
  success: () => { return h(F, null,
    el('circle', { cx: 100, cy: 80, r: 40, className: 'i-brand sf-ill-pop' }),
    el('path', { d: 'M82 81l12 12 24-26', className: 'i-check' }),
    el('rect', { x: 40, y: 46, width: 10, height: 10, rx: 2, className: 'i-accent', transform: 'rotate(20 45 51)' }),
    el('circle', { cx: 160, cy: 52, r: 6, className: 'i-c2' }), el('rect', { x: 150, y: 110, width: 12, height: 6, rx: 3, className: 'i-accent' }),
    el('circle', { cx: 46, cy: 112, r: 4, className: 'i-c2' })); },
  done: () => { return h(F, null,
    el('rect', { x: 52, y: 40, width: 96, height: 96, rx: 12, className: 'i-paper' }),
    [0, 1, 2].map((i: number) => { return h('g', { key: i }, el('rect', { x: 66, y: 58 + i * 24, width: 14, height: 14, rx: 4, className: 'i-brand' }), el('path', { d: 'M69 ' + (65 + i * 24) + 'l3 3 5-6', className: 'i-check-sm' }), el('rect', { x: 88, y: 62 + i * 24, width: 44 - i * 6, height: 6, rx: 3, className: 'i-line' })); }),
    el('path', { d: 'M150 36l4 10 10 4-10 4-4 10-4-10-10-4 10-4z', className: 'i-accent sf-ill-pop' })); },
  welcome: () => { return h(F, null,
    el('rect', { x: 36, y: 50, width: 128, height: 82, rx: 12, className: 'i-paper' }),
    [0, 1, 2, 3].map((c: number) => { return [0, 1].map((r: number) => { return el('rect', { key: c + '-' + r, x: 46 + c * 30, y: 64 + r * 30, width: 24, height: 24, rx: 6, className: (c === 1 && r === 0) ? 'i-brand' : (c === 3 && r === 1) ? 'i-accent' : (c === 2 && r === 0) ? 'i-c2' : 'i-soft-fill' }); }); }),
    el('path', { d: 'M100 18c6 10 18 12 18 26a18 18 0 0 1-36 0c0-14 12-16 18-26z', className: 'i-accent sf-ill-pop' })); }
} satisfies Record<string, () => ReactNode>;

/** ภาพฉากเต็มพื้น อยู่ใน public/illustrations */
export type SceneName = 'desk' | 'schedule' | 'courses' | 'notifications';
export function Scene({ name, className }: { name: SceneName; className?: string }) {
  return <img src={`/illustrations/${name}.svg`} alt="" width={300} height={180} className={className} />;
}

export type ArtName = keyof typeof ART;

export function Illustration({ name, size = 168 }: { name: ArtName; size?: number }) {
  return (
    <svg className="sf-ill" width={size} height={size * 0.8} viewBox="0 0 200 160" aria-hidden>
      <ellipse cx={100} cy={146} rx={70} ry={6} className="i-shadow" />
      <circle cx={100} cy={78} r={62} className="i-halo" />
      <g className="sf-ill-float">{ART[name]()}</g>
    </svg>
  );
}
