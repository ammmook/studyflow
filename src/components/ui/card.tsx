import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function Card({ title, action, children, className, id }: {
  title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; id?: string;
}) {
  return (
    <section id={id} className={cn('sf-card scroll-mt-20 sm:p-5', className)}>
      {(title || action) && (
        <div className="sf-card-head">{title && <h2 className="sf-card-title">{title}</h2>}{action}</div>
      )}
      {children}
    </section>
  );
}
