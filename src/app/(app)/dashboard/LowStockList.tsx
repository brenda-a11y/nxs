'use client';
import Link from 'next/link';
import { AlertTriangle, ArrowRight } from 'lucide-react';

export default function LowStockList({ items }: { items: any[] }) {
  if (!items?.length) {
    return <div className="text-sm text-muted py-8 text-center">Nenhum produto abaixo do mínimo.</div>;
  }
  return (
    <ul className="space-y-2">
      {items.map((p) => {
        const ratio = p.min_stock > 0 ? p.stock / p.min_stock : 0;
        const sev = ratio < 0.3 ? 'danger' : ratio < 0.7 ? 'warning' : 'info';
        return (
          <li key={p.id} className={`flex items-center gap-2 px-3 py-2 rounded-lg border border-app surface-2`}>
            <AlertTriangle size={14} className={
              sev === 'danger' ? 'text-rose-500' : sev === 'warning' ? 'text-amber-500' : 'text-brand-500'
            } />
            <span className="flex-1 text-sm font-medium truncate">{p.name}</span>
            <span className="text-xs text-muted">{p.stock} / {p.min_stock}</span>
          </li>
        );
      })}
      <li>
        <Link href="/estoque" className="text-xs text-brand-500 hover:underline inline-flex items-center gap-1 mt-1">
          Ver estoque completo <ArrowRight size={12} />
        </Link>
      </li>
    </ul>
  );
}
