'use client';

import { cloneElement, useId, type ComponentProps, type ReactElement, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Icon } from './icon';

export function Field({ label, hint, error, required, wide, children }: {
  label: string; hint?: string; error?: string; required?: boolean;
  /** true = เต็มแถวเสมอ, 'narrow' = เต็มแถวเฉพาะจอแคบ (ช่องที่ค่ายาว เช่น วันที่พร้อมเวลา) */
  wide?: boolean | 'narrow';
  children: ReactElement<ComponentProps<'input'>>;
}) {
  const id = useId();
  const message = error ?? hint;
  return (
    <div className={cn('sf-field content-start', wide && (wide === 'narrow' ? 'sf-span-narrow' : 'sf-span-2'))}>
      <label className="sf-label" htmlFor={id}>{label}{required && <span className="sf-req" aria-hidden>*</span>}</label>
      {cloneElement(children, { id, 'aria-describedby': message ? `${id}-d` : undefined, 'aria-invalid': error ? true : undefined, 'aria-required': required })}
      {error ? <span className="sf-error" id={`${id}-d`} role="alert"><Icon name="alert" size={14} />{error}</span>
        : hint && <span className="sf-hint" id={`${id}-d`}>{hint}</span>}
    </div>
  );
}

export const Input = ({ className, ...p }: ComponentProps<'input'>) => <input type="text" {...p} className={cn('sf-input', className)} />;
export const Textarea = ({ className, ...p }: ComponentProps<'textarea'>) => <textarea {...p} className={cn('sf-input', className)} />;

type Option = { value: string | number; label: string };
export function Select({ options, className, ...p }: ComponentProps<'select'> & { options: Option[] }) {
  return (
    <select {...p} className={cn('sf-input', className)}>
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}
export const optionsOf = (labels: Record<string, string>): Option[] => Object.entries(labels).map(([value, label]) => ({ value, label }));

export function CheckBox({ className, ...p }: ComponentProps<'input'>) {
  return (
    <span className={cn('sf-check-box', className)}>
      <input type="checkbox" {...p} />
      <svg viewBox="0 0 20 20" aria-hidden><path d="M5 10.5l3.2 3L15 6.5" /></svg>
    </span>
  );
}
export function Check({ label, ...p }: ComponentProps<'input'> & { label: ReactNode }) {
  return <label className="sf-check"><CheckBox {...p} /><span>{label}</span></label>;
}

export function Switch({ label, description, checked, onChange }: {
  label: string; description?: string; checked: boolean; onChange: (on: boolean) => void;
}) {
  return (
    <label className="sf-switch">
      <span className="sf-switch-text"><span>{label}</span>{description && <small>{description}</small>}</span>
      <button type="button" role="switch" aria-checked={checked} className="sf-switch-track" onClick={() => onChange(!checked)}>
        <span className="sf-switch-thumb" />
      </button>
    </label>
  );
}
