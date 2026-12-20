'use client';

import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';

/** ตัวชี้ที่เลื่อนไปหลังแท็บที่เลือก วัดจาก [data-slot] ภายใน ref */
export function useSlide<T extends HTMLElement>(index: number) {
  const ref = useRef<T>(null);
  const [style, setStyle] = useState<CSSProperties>({ opacity: 0 });
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const measure = () => {
      const el = root.querySelectorAll<HTMLElement>('[data-slot]')[index];
      setStyle(el ? { width: el.offsetWidth, height: el.offsetHeight, transform: `translate(${el.offsetLeft}px, ${el.offsetTop}px)` } : { opacity: 0 });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    return () => observer.disconnect();
  }, [index]);
  return { ref, style };
}

export function SegmentedControl<V extends string>({ label, options, value, onChange }: {
  label: string; options: { value: V; label: string }[]; value: V; onChange: (v: V) => void;
}) {
  const { ref, style } = useSlide<HTMLDivElement>(options.findIndex((o) => o.value === value));
  return (
    <div ref={ref} className="sf-seg" role="group" aria-label={label} data-ready={style.opacity === 0 ? undefined : true}>
      <span className="sf-seg-ind" aria-hidden style={style} />
      {options.map((o) => (
        <button key={o.value} type="button" data-slot aria-pressed={o.value === value} onClick={() => onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  );
}
