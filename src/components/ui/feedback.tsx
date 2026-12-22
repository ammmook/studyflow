import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Icon, type IconName } from './icon';
import { Illustration, Scene, type ArtName, type SceneName } from './illustration';

export type Tone = 'brand' | 'info' | 'success' | 'warning' | 'danger';
const TONE_ICON: Record<Tone, IconName> = { brand: 'info', info: 'info', success: 'check-circle', warning: 'clock', danger: 'alert' };

export function Spinner({ size = 20 }: { size?: number }) {
  return (
    <svg className="sf-spinner" width={size} height={size} viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth={3}>
      <circle cx={12} cy={12} r={9} strokeOpacity={0.2} />
      <path d="M21 12a9 9 0 0 0-9-9" strokeLinecap="round" />
    </svg>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <span className={cn('sf-skel', className)} aria-hidden />;
}

export function Badge({ tone, icon, children }: { tone?: Tone | null; icon?: IconName; children: ReactNode }) {
  return <span className={cn('sf-badge', tone && `sf-tone-${tone}`)}>{icon && <Icon name={icon} />}{children}</span>;
}

export function Banner({ tone = 'info', icon, title, action, children }: {
  tone?: Tone; icon?: IconName; title?: string; action?: ReactNode; children?: ReactNode;
}) {
  return (
    <div className={`sf-banner sf-tone-${tone} py-3 pr-4`} role={tone === 'danger' ? 'alert' : 'status'}>
      <Icon name={icon ?? TONE_ICON[tone]} />
      <span className="sf-banner-msg">{title && <b>{title} </b>}{children}</span>
      {action}
    </div>
  );
}

export function EmptyState({ art = 'empty', scene, title, children, action, compact }: {
  art?: ArtName; scene?: SceneName; title: string; children?: ReactNode; action?: ReactNode; compact?: boolean;
}) {
  return (
    <div className={cn('sf-empty', compact && 'border-0 py-4')}>
      {scene ? <Scene name={scene} className="mb-2 w-full max-w-[280px] rounded-xl" /> : <Illustration name={art} size={compact ? 112 : 168} />}
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export function ProgressBar({ value, label, color }: { value: number; label: ReactNode; color?: string }) {
  return (
    <div className="sf-progress">
      <div className="sf-progress-top"><span className="min-w-0 truncate" title={typeof label === 'string' ? label : undefined}>{label}</span><b>{value}%</b></div>
      <div className="sf-progress-track" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}
        aria-label={typeof label === 'string' ? label : 'ความคืบหน้า'}>
        <div className="sf-progress-fill" style={{ width: `${value}%`, '--c': color } as CSSProperties} />
      </div>
    </div>
  );
}
