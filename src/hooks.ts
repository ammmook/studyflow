'use client';

import { useCallback } from 'react';
import { useApp } from '@/components/app-provider';
import type { CalendarItem } from '@/lib/study';

/** เปิดฟอร์มแก้ไขของรายการที่กดในปฏิทินหรือรายการประจำวัน */
export function useOpenItem() {
  const { data, openForm } = useApp();
  return useCallback((i: Pick<CalendarItem, 'type' | 'ref'>) => {
    if (i.type === 'class') { const item = data.slots.find((s) => s.id === i.ref); if (item) openForm({ kind: 'slot', item }); }
    else if (i.type === 'task') openForm({ kind: 'task', item: data.tasks.find((t) => t.id === i.ref) });
    else openForm({ kind: 'event', item: data.events.find((e) => e.id === i.ref) });
  }, [data, openForm]);
}
