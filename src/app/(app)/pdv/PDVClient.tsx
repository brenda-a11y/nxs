'use client';
import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import {
  Search, Plus, Minus, Trash2, X, Percent, UserPlus, Receipt, ScanBarcode, Keyboard,
} from 'lucide-react';
import { formatBRL, parseBR, cn } from '@/lib/utils';
import PaymentModal, { PaymentEntry } from './PaymentModal';

interface Product {
  id: number; name: string; barcode: string | null; sku: string | null;
  unit: string; sale_price: number; stock: number; category_name: string | null;
}
interface CartLine {
  id: string; product: Product; quantity: number; unit_price: number; discount: number;
}
interface Customer { id: number; name: string; document: string | null; }

export default function PDVClient({ userName }: { userName: string }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<CartLine[]>([]);
  const [discountPct, setDiscountPct] = useState(0);
  const [surcharge, setSurcharge] = useState(0);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [showPay, setShowPay] = useState(false);
  const [showCustomer, setShowCustomer] = useState(false);
  const [toast, setToast] = useState<{ msg: string; kind: 'ok' | 'err' } | null>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => { fetch('/api/products?active=1&limit=200').then(r => r.json()).then(d => setProducts(d.items || [])); }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'F2') { e.preventDefault(); searchRef.current?.focus(); }
      if (e.key === 'F4') { e.preventDefault(); if (cart.length) setShowPay(true); }
      if (e.key === 'F8') { e.preventDefault(); setShowCustomer(true); }
      if (e.key === 'Escape') { setShowPay(false); setShowCustomer(false); }
      if (e.key === 'F6') { e.preventDefault(); cancelSale(); }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cart.length]);

  const filtered = useMemo(() => {
    if (!search.trim()) return products.slice(0, 24);
    const q = search.toLowerCase();
    return products.filter((p) =>
      p.name.toLowerCase().includes(q) ||
      (p.barcode || '').includes(q) ||
      (p.sku || '').toLowerCase().includes(q),
    ).slice(0, 24);
  }, [products, search]);

  function addProduct(p: Product, qty = 1) {
    setCart((c) => {
      const idx = c.findIndex((l) => l.product.id === p.id);
      if (idx >= 0) {
        const copy = [...c]; copy[idx] = { ...copy[idx], quantity: copy[idx].quantity + qty }; return copy;
      }
      return [...c, { id: crypto.randomUUID(), product: p, quantity: qty, unit_price: p.sale_price, discount: 0 }];
    });
    setToast({ msg: `${p.name} adicionado`, kind: 'ok' });
    setTimeout(() => setToast(null), 1500);
  }

  function onSearchEnter(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const q = search.trim();
    if (!q) return;
    const exact = products.find((p) => p.barcode === q || p.sku === q);
    if (exact) { addProduct(exact); setSearch(''); return; }
    if (filtered[activeIdx]) { addProduct(filtered[activeIdx]); setSearch(''); }
  }

  function updateLine(id: string, patch: Partial<CartLine>) {
    setCart((c) => c.map((l) => l.id === id ? { ...l, ...patch } : l));
  }
  function removeLine(id: string) { setCart((c) => c.filter((l) => l.id !== id)); }

  function cancelSale() {
    if (!cart.length) return;
    if (confirm('Cancelar venda atual? Todos os itens serão removidos.')) {
      setCart([]); setDiscountPct(0); setSurcharge(0); setCustomer(null);
    }
  }

  const subtotal = cart.reduce((s, l) => s + l.unit_price * l.quantity - l.discount, 0);
  const discountValue = subtotal * (discountPct / 100);
  const total = Math.max(0, subtotal - discountValue + surcharge);
  const itemCount = cart.reduce((s, l) => s + l.quantity, 0);

  async function finalize(payments: PaymentEntry[]) {
    const body = {
      customer_id: customer?.id ?? null,
      discount: discountValue,
      surcharge,
      items: cart.map((l) => ({
        product_id: l.product.id, description: l.product.name,
        quantity: l.quantity, unit_price: l.unit_price, discount: l.discount,
      })),
      payments: payments.map((p) => ({ method: p.method, amount: p.amount, installments: p.installments || 1 })),
    };
    const r = await fetch('/api/sales', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!r.ok) {
      const j = await r.json().catch(() => ({}));
      setToast({ msg: j.error || 'Erro ao finalizar', kind: 'err' });
      setTimeout(() => setToast(null), 2500);
      return;
    }
    const j = await r.json();
    setToast({ msg: `Venda #${j.sale.id} finalizada — ${formatBRL(total)}`, kind: 'ok' });
    setCart([]); setDiscountPct(0); setSurcharge(0); setCustomer(null); setShowPay(false);
    setTimeout(() => setToast(null), 3000);
    setTimeout(() => window.print(), 200);
  }

  return (
    <div className="grid grid-cols-12 gap-4 h-[calc(100vh-7rem)]">
      <section className="col-span-12 lg:col-span-7 flex flex-col gap-3 min-h-0">
        <div className="card card-pad space-y-3">
          <div className="flex items-center gap-2">
            <ScanBarcode size={18} className="text-brand-500" />
            <h2 className="font-semibold">PDV — Frente de Caixa</h2>
            <div className="ml-auto text-xs text-muted hidden sm:flex items-center gap-1">
              <Keyboard size={12} /> F2 buscar · F4 pagar · F6 cancelar · F8 cliente
            </div>
          </div>
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              ref={searchRef}
              className="input pl-9 text-base"
              placeholder="Bipe um código de barras ou digite o nome do produto…"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setActiveIdx(0); }}
              onKeyDown={onSearchEnter}
              autoFocus
            />
          </div>
        </div>

        <div className="card flex-1 overflow-hidden flex flex-col min-h-0">
          <div className="overflow-y-auto flex-1 p-3">
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2">
              {filtered.map((p, i) => (
                <button
                  key={p.id}
                  onClick={() => addProduct(p)}
                  className={cn(
                    'text-left p-3 rounded-lg border border-app surface-2 hover:border-brand-500 hover:shadow transition group',
                    i === activeIdx && search && 'border-brand-500 ring-2 ring-brand-500/30',
                  )}>
                  <div className="text-[10px] uppercase tracking-wider text-muted">{p.category_name || 'Geral'}</div>
                  <div className="font-medium text-sm leading-snug line-clamp-2 min-h-[2.5rem]">{p.name}</div>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="font-bold text-brand-500">{formatBRL(p.sale_price)}</span>
                    <span className="text-[10px] text-muted">est: {p.stock} {p.unit}</span>
                  </div>
                </button>
              ))}
              {!filtered.length && (
                <div className="col-span-full text-center text-sm text-muted py-12">
                  Nenhum produto encontrado.
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <aside className="col-span-12 lg:col-span-5 flex flex-col gap-3 min-h-0">
        <div className="card card-pad flex items-center gap-3">
          <button onClick={() => setShowCustomer(true)} className="btn-secondary flex-1 justify-start">
            <UserPlus size={16} />
            <span className="truncate">{customer ? customer.name : 'Cliente: Consumidor Final'}</span>
          </button>
          {customer && (
            <button onClick={() => setCustomer(null)} className="btn-ghost btn-sm" title="Remover cliente">
              <X size={14} />
            </button>
          )}
        </div>

        <div className="card flex-1 overflow-hidden flex flex-col min-h-0">
          <div className="px-4 py-3 border-b border-app flex items-center justify-between">
            <div className="font-semibold text-sm">Itens da venda <span className="text-muted">({cart.length})</span></div>
            {cart.length > 0 && (
              <button onClick={cancelSale} className="btn-ghost btn-sm text-rose-500" title="Cancelar venda (F6)">
                <Trash2 size={14} /> Cancelar
              </button>
            )}
          </div>
          <div className="flex-1 overflow-y-auto">
            {cart.length === 0 ? (
              <div className="h-full grid place-items-center text-sm text-muted p-8 text-center">
                Adicione produtos para começar a venda.<br />
                <span className="text-xs">Use o leitor de código de barras ou clique nos produtos.</span>
              </div>
            ) : (
              <ul className="divide-y divide-app">
                {cart.map((l) => (
                  <li key={l.id} className="p-3 flex items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-sm truncate">{l.product.name}</div>
                      <div className="text-xs text-muted">{formatBRL(l.unit_price)} / {l.product.unit}</div>
                    </div>
                    <div className="flex items-center gap-1 surface-2 border border-app rounded-lg">
                      <button onClick={() => updateLine(l.id, { quantity: Math.max(0.001, l.quantity - 1) })}
                        className="p-1.5 hover:bg-black/5 dark:hover:bg-white/5 rounded-l-lg"><Minus size={12} /></button>
                      <input
                        className="w-12 text-center bg-transparent text-sm tabular-nums focus:outline-none"
                        value={l.quantity}
                        onChange={(e) => updateLine(l.id, { quantity: Math.max(0, Number(e.target.value.replace(',', '.')) || 0) })}
                      />
                      <button onClick={() => updateLine(l.id, { quantity: l.quantity + 1 })}
                        className="p-1.5 hover:bg-black/5 dark:hover:bg-white/5 rounded-r-lg"><Plus size={12} /></button>
                    </div>
                    <div className="font-semibold tabular-nums w-24 text-right">
                      {formatBRL(l.unit_price * l.quantity - l.discount)}
                    </div>
                    <button onClick={() => removeLine(l.id)} className="p-1.5 text-rose-500 hover:bg-rose-500/10 rounded">
                      <X size={14} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="card card-pad space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="label">Desc. %</span>
              <div className="relative mt-1">
                <Percent size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                <input type="number" className="input pl-9" min={0} max={100} step="0.01"
                  value={discountPct} onChange={(e) => setDiscountPct(Math.max(0, Math.min(100, Number(e.target.value) || 0)))} />
              </div>
            </label>
            <label className="block">
              <span className="label">Acréscimo R$</span>
              <input type="text" className="input mt-1" inputMode="decimal"
                value={surcharge ? surcharge.toFixed(2).replace('.', ',') : ''}
                onChange={(e) => setSurcharge(parseBR(e.target.value))} />
            </label>
          </div>
          <div className="surface-2 rounded-lg p-3 space-y-1 text-sm">
            <div className="flex justify-between text-muted"><span>Itens</span><span>{itemCount}</span></div>
            <div className="flex justify-between text-muted"><span>Subtotal</span><span>{formatBRL(subtotal)}</span></div>
            {discountValue > 0 && <div className="flex justify-between text-rose-500"><span>Desconto</span><span>- {formatBRL(discountValue)}</span></div>}
            {surcharge > 0 && <div className="flex justify-between text-amber-500"><span>Acréscimo</span><span>+ {formatBRL(surcharge)}</span></div>}
            <div className="flex justify-between text-2xl font-bold pt-2 border-t border-app">
              <span>Total</span><span className="text-brand-500">{formatBRL(total)}</span>
            </div>
          </div>
          <button
            onClick={() => setShowPay(true)}
            disabled={!cart.length}
            className="btn-success btn-lg w-full font-bold text-base">
            <Receipt size={18} /> Finalizar venda <span className="kbd ml-2">F4</span>
          </button>
        </div>
      </aside>

      {toast && (
        <div className={cn(
          'fixed bottom-6 right-6 z-40 px-4 py-3 rounded-lg shadow-lg text-sm font-medium animate-slide-up',
          toast.kind === 'ok' ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white',
        )}>
          {toast.msg}
        </div>
      )}

      {showPay && (
        <PaymentModal total={total} onClose={() => setShowPay(false)} onConfirm={finalize} />
      )}
      {showCustomer && (
        <CustomerPicker onClose={() => setShowCustomer(false)} onPick={(c) => { setCustomer(c); setShowCustomer(false); }} />
      )}
    </div>
  );
}

function CustomerPicker({ onClose, onPick }: { onClose: () => void; onPick: (c: Customer) => void }) {
  const [q, setQ] = useState('');
  const [items, setItems] = useState<Customer[]>([]);
  useEffect(() => {
    fetch('/api/customers?q=' + encodeURIComponent(q)).then(r => r.json()).then(d => setItems(d.items || []));
  }, [q]);
  return (
    <div className="fixed inset-0 z-30 bg-black/60 grid place-items-center p-4 animate-fade-in" onClick={onClose}>
      <div className="card w-full max-w-lg" onClick={(e) => e.stopPropagation()}>
        <div className="card-pad border-b border-app flex items-center gap-2">
          <Search size={16} />
          <input autoFocus className="flex-1 bg-transparent outline-none text-sm" placeholder="Buscar cliente por nome ou CPF…" value={q} onChange={(e) => setQ(e.target.value)} />
          <button onClick={onClose} className="btn-ghost btn-sm"><X size={14} /></button>
        </div>
        <div className="max-h-80 overflow-y-auto">
          {items.map((c) => (
            <button key={c.id} onClick={() => onPick(c)} className="w-full text-left px-4 py-3 hover:bg-black/5 dark:hover:bg-white/5 border-b border-app last:border-0">
              <div className="font-medium text-sm">{c.name}</div>
              {c.document && <div className="text-xs text-muted">{c.document}</div>}
            </button>
          ))}
          {!items.length && <div className="text-center text-sm text-muted py-8">Nenhum cliente.</div>}
        </div>
      </div>
    </div>
  );
}
