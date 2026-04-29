'use client';
import { useEffect, useMemo, useState } from 'react';
import { Search, Plus, Minus, ShoppingCart, Send, BellRing, X, CheckCircle2 } from 'lucide-react';
import { formatBRL, cn } from '@/lib/utils';

interface Product {
  id: number; name: string; description: string | null;
  sale_price: number; category_name: string | null; image: string | null;
}

export default function MenuClient({ table, company, token }: { table: any; company: any; token: string }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('Todas');
  const [cart, setCart] = useState<Record<number, number>>({});
  const [notes, setNotes] = useState('');
  const [showCart, setShowCart] = useState(false);
  const [showCallToast, setShowCallToast] = useState(false);
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    fetch('/api/menu/' + token).then(r => r.json()).then(j => setProducts(j.items || []));
  }, [token]);

  const cats = useMemo(() => {
    const s = new Set<string>();
    products.forEach((p) => p.category_name && s.add(p.category_name));
    return ['Todas', ...Array.from(s).sort()];
  }, [products]);

  const filtered = useMemo(() => {
    let list = products;
    if (category !== 'Todas') list = list.filter((p) => p.category_name === category);
    if (q.trim()) list = list.filter((p) => p.name.toLowerCase().includes(q.toLowerCase()));
    return list;
  }, [products, q, category]);

  const grouped = useMemo(() => {
    const g: Record<string, Product[]> = {};
    filtered.forEach((p) => {
      const c = p.category_name || 'Outros';
      (g[c] ||= []).push(p);
    });
    return g;
  }, [filtered]);

  function inc(id: number, by = 1) { setCart((c) => ({ ...c, [id]: Math.max(0, (c[id] || 0) + by) })); }

  const cartCount = Object.values(cart).reduce((s, n) => s + n, 0);
  const cartTotal = Object.entries(cart).reduce((s, [pid, q]) => {
    const p = products.find((x) => x.id === Number(pid));
    return s + (p ? p.sale_price * q : 0);
  }, 0);

  async function callWaiter() {
    await fetch('/api/tables/' + table.id + '/call', { method: 'POST' });
    setShowCallToast(true);
    setTimeout(() => setShowCallToast(false), 3000);
  }

  async function sendOrder() {
    if (!cartCount) return;
    setSending(true);
    const items = Object.entries(cart).map(([pid, qty]) => ({ product_id: Number(pid), quantity: qty }));
    const r = await fetch('/api/menu/' + token + '/order', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items, notes }),
    });
    setSending(false);
    if (r.ok) {
      setSent(true); setCart({}); setNotes('');
      setTimeout(() => { setSent(false); setShowCart(false); }, 2500);
    } else {
      alert('Erro ao enviar pedido');
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-brand-950 to-slate-950 text-white pb-32">
      <header className="sticky top-0 z-10 bg-slate-900/95 backdrop-blur border-b border-slate-800 px-4 py-3 flex items-center gap-3">
        <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 grid place-items-center font-bold">N</div>
        <div className="flex-1 min-w-0">
          <h1 className="font-bold leading-tight truncate">{company.name}</h1>
          <div className="text-[11px] text-slate-400">Mesa <strong className="text-amber-400">{table.number}</strong>{table.area ? ` · ${table.area}` : ''}</div>
        </div>
        <button onClick={callWaiter} className="px-3 py-2 rounded-lg bg-amber-500 text-slate-900 font-semibold text-xs flex items-center gap-1.5 active:scale-95">
          <BellRing size={14} /> Garçom
        </button>
      </header>

      <div className="px-4 py-3 sticky top-[68px] z-[5] bg-slate-900/80 backdrop-blur space-y-2">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="w-full bg-slate-800 border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-sm placeholder:text-slate-500"
            placeholder="Buscar prato ou bebida…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {cats.map((c) => (
            <button key={c} onClick={() => setCategory(c)}
              className={cn('px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap',
                category === c ? 'bg-amber-500 text-slate-900' : 'bg-slate-800 text-slate-300')}>
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 space-y-6">
        {Object.entries(grouped).map(([cat, list]) => (
          <section key={cat}>
            <h2 className="text-amber-400 font-bold uppercase text-sm tracking-wider mb-2">{cat}</h2>
            <div className="space-y-2">
              {list.map((p) => {
                const q = cart[p.id] || 0;
                return (
                  <div key={p.id} className="bg-slate-800/60 border border-slate-700 rounded-xl p-3 flex gap-3">
                    <div className="w-16 h-16 rounded-lg bg-gradient-to-br from-amber-600/30 to-rose-700/30 flex items-center justify-center text-2xl font-bold shrink-0 overflow-hidden">
                      {p.image ? <img src={p.image} alt={p.name} className="w-full h-full object-cover" /> : p.name[0]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold leading-tight">{p.name}</h3>
                      {p.description && <p className="text-xs text-slate-400 line-clamp-2 mt-0.5">{p.description}</p>}
                      <div className="flex items-center justify-between mt-2">
                        <span className="font-bold text-amber-400">{formatBRL(p.sale_price)}</span>
                        {q > 0 ? (
                          <div className="flex items-center gap-1 bg-slate-900 rounded-lg border border-slate-700">
                            <button onClick={() => inc(p.id, -1)} className="p-2 active:bg-slate-700 rounded-l-lg"><Minus size={14} /></button>
                            <span className="px-2 font-bold tabular-nums">{q}</span>
                            <button onClick={() => inc(p.id, 1)} className="p-2 active:bg-slate-700 rounded-r-lg"><Plus size={14} /></button>
                          </div>
                        ) : (
                          <button onClick={() => inc(p.id, 1)} className="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-900 text-sm font-semibold active:scale-95">
                            <Plus size={14} className="inline -mt-0.5" /> Adicionar
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
        {filtered.length === 0 && <div className="text-center py-12 text-slate-500 text-sm">Nada encontrado.</div>}
      </div>

      {cartCount > 0 && (
        <button onClick={() => setShowCart(true)}
          className="fixed bottom-4 left-4 right-4 z-20 bg-amber-500 text-slate-900 rounded-xl py-4 px-5 font-bold flex items-center justify-between shadow-2xl shadow-amber-500/30 active:scale-95">
          <span className="flex items-center gap-2">
            <ShoppingCart size={18} /> {cartCount} item(s) no pedido
          </span>
          <span className="text-lg tabular-nums">{formatBRL(cartTotal)}</span>
        </button>
      )}

      {showCart && (
        <div className="fixed inset-0 z-30 bg-black/80 grid items-end sm:place-items-center" onClick={() => setShowCart(false)}>
          <div className="bg-slate-900 rounded-t-2xl sm:rounded-2xl border-t sm:border border-slate-700 w-full sm:max-w-md max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
            <header className="p-4 border-b border-slate-800 flex items-center">
              <h3 className="font-bold">Seu pedido — Mesa {table.number}</h3>
              <button onClick={() => setShowCart(false)} className="ml-auto p-1 hover:bg-slate-800 rounded"><X size={18} /></button>
            </header>
            {sent ? (
              <div className="p-8 text-center space-y-3">
                <div className="w-20 h-20 mx-auto rounded-full bg-emerald-500/20 grid place-items-center">
                  <CheckCircle2 className="text-emerald-400" size={48} />
                </div>
                <h3 className="text-2xl font-bold text-emerald-400">Pedido enviado!</h3>
                <p className="text-sm text-slate-400">Sua comida já está sendo preparada.</p>
              </div>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto p-4 space-y-2">
                  {Object.entries(cart).filter(([, q]) => q > 0).map(([pid, q]) => {
                    const p = products.find((x) => x.id === Number(pid))!;
                    return (
                      <div key={pid} className="flex items-center gap-3 bg-slate-800 rounded-lg p-2">
                        <div className="flex-1">
                          <div className="font-medium text-sm">{p.name}</div>
                          <div className="text-xs text-slate-400">{formatBRL(p.sale_price)} cada</div>
                        </div>
                        <div className="flex items-center gap-1 bg-slate-900 rounded-lg">
                          <button onClick={() => inc(p.id, -1)} className="p-2"><Minus size={12} /></button>
                          <span className="px-1 text-sm font-bold w-6 text-center">{q}</span>
                          <button onClick={() => inc(p.id, 1)} className="p-2"><Plus size={12} /></button>
                        </div>
                        <div className="font-bold text-amber-400 w-20 text-right tabular-nums">{formatBRL(p.sale_price * q)}</div>
                      </div>
                    );
                  })}
                  <textarea value={notes} onChange={(e) => setNotes(e.target.value)}
                    rows={2} placeholder="Observações (sem cebola, ponto da carne…)"
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-sm placeholder:text-slate-500" />
                </div>
                <footer className="p-4 border-t border-slate-800 space-y-2">
                  <div className="flex items-baseline justify-between">
                    <span className="text-slate-400 text-sm">Total</span>
                    <span className="text-2xl font-bold text-amber-400 tabular-nums">{formatBRL(cartTotal)}</span>
                  </div>
                  <button onClick={sendOrder} disabled={sending}
                    className="w-full bg-amber-500 text-slate-900 rounded-xl py-3 font-bold flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50">
                    <Send size={16} /> {sending ? 'Enviando…' : 'Enviar para a cozinha'}
                  </button>
                </footer>
              </>
            )}
          </div>
        </div>
      )}

      {showCallToast && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-30 bg-emerald-500 text-slate-900 rounded-full px-4 py-2 text-sm font-bold shadow-lg flex items-center gap-2">
          <BellRing size={14} /> O garçom foi avisado!
        </div>
      )}
    </div>
  );
}
