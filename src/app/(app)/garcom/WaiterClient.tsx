'use client';
import { useEffect, useMemo, useState } from 'react';
import {
  ConciergeBell, ChefHat, Plus, Minus, X, ArrowLeft, Search, Send,
  UtensilsCrossed, RefreshCw, MessageSquareWarning, BellRing, CheckCircle2,
} from 'lucide-react';
import { formatBRL, cn } from '@/lib/utils';

type View = 'tables' | 'order';

interface Table {
  id: number; number: string; area: string | null; status: string;
  current_order_id: number | null; call_waiter: number;
}
interface Product {
  id: number; name: string; sale_price: number; category_name: string | null;
  unit: string; stock: number;
}
interface OrderItem {
  id: number; product_id: number; product_name: string;
  quantity: number; unit_price: number; total: number; status: string; notes?: string;
}
interface Order { id: number; total: number; items: OrderItem[]; }

export default function WaiterClient({ userName }: { userName: string }) {
  const [view, setView] = useState<View>('tables');
  const [tables, setTables] = useState<Table[]>([]);
  const [selected, setSelected] = useState<Table | null>(null);
  const [order, setOrder] = useState<Order | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [q, setQ] = useState('');
  const [category, setCategory] = useState<string>('Todas');
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<Record<number, number>>({});
  const [notes, setNotes] = useState('');
  const [calls, setCalls] = useState<Table[]>([]);

  async function loadTables() {
    const r = await fetch('/api/tables');
    const j = await r.json();
    setTables(j.items || []);
    setCalls((j.items || []).filter((t: Table) => t.call_waiter));
  }
  async function loadProducts() {
    const r = await fetch('/api/products?active=1&limit=400');
    setProducts((await r.json()).items || []);
  }
  useEffect(() => { loadTables(); loadProducts(); }, []);
  useEffect(() => {
    const i = setInterval(loadTables, 8000);
    return () => clearInterval(i);
  }, []);

  async function openTable(t: Table) {
    setSelected(t);
    setBusy(true);
    if (!t.current_order_id) {
      const r = await fetch('/api/orders', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ table_id: t.id, type: 'mesa' }),
      });
      const j = await r.json();
      setOrder({ id: j.order.id, total: 0, items: [] });
    } else {
      const r = await fetch('/api/orders/' + t.current_order_id);
      const j = await r.json();
      const items = (j.order.items || []).map((it: any) => ({
        id: it.id, product_id: it.product_id, product_name: it.product_name,
        quantity: it.quantity, unit_price: it.unit_price, total: it.total,
        status: it.status, notes: it.notes,
      }));
      setOrder({ id: j.order.id, total: j.order.total || 0, items });
    }
    setPending({}); setNotes('');
    setView('order');
    setBusy(false);
  }

  function back() { setView('tables'); setSelected(null); setOrder(null); loadTables(); }

  function inc(id: number, by = 1) { setPending((p) => ({ ...p, [id]: Math.max(0, (p[id] || 0) + by) })); }
  function set(id: number, q: number) { setPending((p) => ({ ...p, [id]: Math.max(0, q) })); }

  async function sendToKitchen() {
    if (!order) return;
    const entries = Object.entries(pending).filter(([, q]) => q > 0);
    if (!entries.length) return;
    setBusy(true);
    for (const [pid, qty] of entries) {
      const prod = products.find((p) => p.id === Number(pid));
      if (!prod) continue;
      await fetch('/api/orders/' + order.id + '/items', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product_id: prod.id, quantity: qty, unit_price: prod.sale_price,
          destination: detectDestination(prod), notes: notes || null,
        }),
      });
    }
    await openTable(selected!);
    setBusy(false);
  }

  async function clearCall(table: Table) {
    await fetch('/api/tables/' + table.id + '/call', { method: 'DELETE' });
    loadTables();
  }

  const filtered = useMemo(() => {
    let list = products;
    if (category !== 'Todas') list = list.filter((p) => p.category_name === category);
    if (q.trim()) {
      const ql = q.toLowerCase();
      list = list.filter((p) => p.name.toLowerCase().includes(ql));
    }
    return list.slice(0, 80);
  }, [products, q, category]);

  const cats = useMemo(() => {
    const s = new Set<string>();
    products.forEach((p) => p.category_name && s.add(p.category_name));
    return ['Todas', ...Array.from(s).sort()];
  }, [products]);

  const pendingCount = Object.values(pending).reduce((s, n) => s + n, 0);
  const pendingTotal = Object.entries(pending).reduce((s, [pid, q]) => {
    const p = products.find((x) => x.id === Number(pid));
    return s + (p ? p.sale_price * q : 0);
  }, 0);

  if (view === 'tables') {
    return (
      <div className="-m-4 lg:-m-6 min-h-[calc(100vh-4rem)] bg-gradient-to-b from-brand-950/30 to-transparent">
        <div className="sticky top-16 z-10 surface border-b border-app px-4 py-3 flex items-center gap-3">
          <ConciergeBell className="text-brand-500" size={20} />
          <div className="flex-1">
            <h2 className="font-bold leading-none">Garçom — {userName}</h2>
            <div className="text-[11px] text-muted">{tables.filter(t => t.status === 'ocupada').length} mesa(s) ocupada(s)</div>
          </div>
          <button onClick={loadTables} className="btn-ghost btn-sm"><RefreshCw size={14} /></button>
        </div>

        {calls.length > 0 && (
          <div className="px-4 mt-3 space-y-2">
            {calls.map((t) => (
              <div key={t.id} className="flex items-center gap-3 rounded-xl border-2 border-rose-500 bg-rose-500/10 px-3 py-2 animate-pulse">
                <BellRing className="text-rose-500" size={20} />
                <span className="font-bold">Mesa {t.number} chamou!</span>
                <button onClick={() => clearCall(t)} className="btn-ghost btn-sm ml-auto"><X size={14} /></button>
                <button onClick={() => openTable(t)} className="btn-primary btn-sm">Atender</button>
              </div>
            ))}
          </div>
        )}

        <div className="p-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {tables.map((t) => {
            const ocupada = t.status === 'ocupada';
            return (
              <button key={t.id} onClick={() => openTable(t)}
                className={cn(
                  'aspect-square rounded-2xl border-2 p-3 flex flex-col items-center justify-center transition active:scale-95',
                  ocupada ? 'border-amber-500 bg-amber-500/15 text-amber-500'
                          : 'border-emerald-500 bg-emerald-500/10 text-emerald-500',
                  t.call_waiter && 'ring-4 ring-rose-500 animate-pulse',
                )}>
                <UtensilsCrossed size={28} />
                <div className="font-bold text-3xl mt-1">{t.number}</div>
                <div className="text-[10px] uppercase opacity-80">{ocupada ? 'Ocupada' : 'Livre'}</div>
                {t.area && <div className="text-[10px] opacity-60">{t.area}</div>}
              </button>
            );
          })}
          {!tables.length && (
            <div className="col-span-full text-center py-12 text-muted text-sm">
              Nenhuma mesa cadastrada. Peça ao gerente para cadastrar em <strong>Mesas / Salão</strong>.
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="-m-4 lg:-m-6 min-h-[calc(100vh-4rem)]">
      <div className="sticky top-16 z-10 surface border-b border-app px-3 py-2 flex items-center gap-2">
        <button onClick={back} className="btn-ghost"><ArrowLeft size={16} /></button>
        <div className="flex-1">
          <div className="font-bold leading-none">Mesa {selected?.number}</div>
          <div className="text-[11px] text-muted">Comanda #{order?.id} · {selected?.area || '-'}</div>
        </div>
        {order?.items?.length ? (
          <span className="badge-warning">{order.items.length} item(s) na mesa</span>
        ) : null}
      </div>

      {order && order.items.length > 0 && (
        <div className="m-3 surface-2 border border-app rounded-xl p-3">
          <div className="text-xs uppercase text-muted mb-2 font-semibold">Itens já enviados</div>
          <ul className="text-sm space-y-1">
            {order.items.map((it) => (
              <li key={it.id} className="flex items-center gap-2">
                <CheckCircle2 size={12} className={
                  it.status === 'pronto' ? 'text-emerald-500' : it.status === 'preparando' ? 'text-amber-500' : 'text-muted'
                } />
                <span className="flex-1 truncate">{it.quantity}× {it.product_name}</span>
                <span className="tabular-nums text-muted">{formatBRL(it.total)}</span>
              </li>
            ))}
          </ul>
          <div className="border-t border-app mt-2 pt-2 flex justify-between text-sm font-bold">
            <span>Subtotal</span><span className="tabular-nums">{formatBRL(order.total)}</span>
          </div>
        </div>
      )}

      <div className="px-3 pb-2 sticky top-[6.5rem] z-[5] surface backdrop-blur space-y-2">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input className="input pl-9" placeholder="Buscar produto…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="flex gap-1 overflow-x-auto pb-1 -mx-1 px-1">
          {cats.map((c) => (
            <button key={c} onClick={() => setCategory(c)}
              className={cn(
                'px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap border',
                category === c ? 'bg-brand-600 text-white border-brand-600' : 'border-app surface-2',
              )}>{c}</button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 p-3 pb-32">
        {filtered.map((p) => {
          const q = pending[p.id] || 0;
          return (
            <div key={p.id} className={cn(
              'rounded-xl border p-3 transition flex flex-col',
              q > 0 ? 'border-brand-500 ring-2 ring-brand-500/20 bg-brand-500/5' : 'border-app surface-2',
            )}>
              <div className="text-[10px] uppercase text-muted mb-0.5">{p.category_name || 'Geral'}</div>
              <div className="font-medium text-sm leading-snug line-clamp-2 flex-1 min-h-[2.5rem]">{p.name}</div>
              <div className="font-bold text-brand-500 mt-1">{formatBRL(p.sale_price)}</div>
              {q > 0 ? (
                <div className="mt-2 flex items-center gap-1 surface border border-app rounded-lg">
                  <button onClick={() => inc(p.id, -1)} className="p-2 active:bg-black/10 rounded-l-lg"><Minus size={14} /></button>
                  <input className="flex-1 text-center bg-transparent text-base font-bold w-full"
                    value={q} onChange={(e) => set(p.id, Number(e.target.value) || 0)} />
                  <button onClick={() => inc(p.id, 1)} className="p-2 active:bg-black/10 rounded-r-lg"><Plus size={14} /></button>
                </div>
              ) : (
                <button onClick={() => inc(p.id, 1)} className="btn-primary btn-sm mt-2 w-full">
                  <Plus size={14} /> Adicionar
                </button>
              )}
            </div>
          );
        })}
      </div>

      {pendingCount > 0 && (
        <div className="fixed bottom-0 left-0 right-0 surface border-t border-app p-3 z-20 shadow-xl">
          <input className="input mb-2 text-sm" placeholder="Observação (ex: sem cebola, ponto da carne)…"
            value={notes} onChange={(e) => setNotes(e.target.value)} />
          <button onClick={sendToKitchen} disabled={busy} className="btn-success btn-lg w-full font-bold">
            <Send size={16} /> Enviar {pendingCount} item(s) — {formatBRL(pendingTotal)}
            <ChefHat size={16} className="ml-1 opacity-70" />
          </button>
        </div>
      )}
    </div>
  );
}

function detectDestination(p: Product): string {
  const cat = (p.category_name || '').toLowerCase();
  if (cat.includes('beb') || cat.includes('cerv') || cat.includes('drink') || cat.includes('vinho')) return 'bar';
  return 'cozinha';
}
