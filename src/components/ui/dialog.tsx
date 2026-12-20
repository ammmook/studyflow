'use client';

import { Dialog as Primitive } from 'radix-ui';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { IconButton } from './button';

/** กล่องกลางจอ และเป็น bottom sheet บนมือถือ */
export function Dialog({ open, onClose, title, description, wide, children }: {
  open: boolean; onClose: () => void; title: string; description?: string; wide?: boolean; children: ReactNode;
}) {
  return (
    <Primitive.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Primitive.Portal>
        <Primitive.Overlay className="sf-dialog-scrim fixed inset-0 z-40 overflow-y-auto overscroll-contain">
          <Primitive.Content
            className={cn('sf-dialog sf-dialog-in outline-none', wide && 'sf-dialog-wide')}
            {...(description ? {} : { 'aria-describedby': undefined })}
          >
            <div className="flex items-start justify-between gap-2">
              <Primitive.Title asChild><h2 className="pt-1.5">{title}</h2></Primitive.Title>
              <Primitive.Close asChild><IconButton icon="x" label="ปิด" className="-mr-2" /></Primitive.Close>
            </div>
            {description && <Primitive.Description>{description}</Primitive.Description>}
            {children}
          </Primitive.Content>
        </Primitive.Overlay>
      </Primitive.Portal>
    </Primitive.Root>
  );
}
