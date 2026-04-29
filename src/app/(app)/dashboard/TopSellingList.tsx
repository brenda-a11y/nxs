'use client';
import { formatBRL, formatNumber } from '@/lib/utils';

export default function TopSellingList({ items }: { items: any[] }) {
  if (!items?.length) {
    return <div className="text-sm text-muted py-8 text-center">Sem vendas registradas no mês.</div>;
  }
  const max = Math.max(...items.map((i) => Number(i.total) || 0), 1);
  return (
    <ul className="space-y-2.5">
      {items.map((p, idx) => {
        const pct = (Number(p.total) / max) * 100;
        return (
          <li key={p.id} className="space-y-1">
            <div className="flex items-baseline gap-3 text-sm">
              <span className="w-5 h-5 grid place-items-center rounded-full surface-2 text-[11px] font-semibold border border-app">{idx + 1}</span>
              <span className="flex-1 truncate font-medium">{p.name}</span>
              <span className="text-muted text-xs">{formatNumber(p.qty, 0)} un</span>
              <span className="font-semibold tabular-nums">{formatBRL(p.total)}</span>
            </div>
            <div className="h-1.5 bg-black/5 dark:bg-white/5 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-brand-500 to-brand-700 rounded-full" style={{ width: `${pct}%` }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
