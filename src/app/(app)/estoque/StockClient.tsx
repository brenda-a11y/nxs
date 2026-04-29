'use client';
import { useEffect, useState } from 'react';
import { Boxes, AlertCircle, PackageX, Coins, RefreshCw, Plus, Minus, Pencil, Sparkles } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import Modal from '@/components/ui/Modal';
import { formatBRL, formatNumber } from '@/lib/utils';

export default function StockClient({ stats }: { stats: any }) {
  const [items, setItems] = useState<any[]>([]);
  const [adjusting, setAdjusting] = useState<any | null>(null);
  const [tipo, setTipo] = useState<'entrada' | 'saida' | 'ajuste' | 'perda'>('entrada');
  const [qty, setQty] = useState('');
  const [reason, setReason] = useState('');

  async function load() {
    const r = await fetch('/api/products?active=1&limit=500');
    setItems((await r.json()).items || []);
  }
  useEffect(() => { load(); }, []);

  async function submitAdjust() {
    if (!adjusting || !qty) return;
    await fetch('/api/stock/movement', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ product_id: adjusting.id, type: tipo, quantity: Number(qty), reason }),
    });
    setAdjusting(null); setQty(''); setReason(''); load();
  }

  return (
    <div className="max-w-[1600px] mx-auto">
      <PageHeader title="Estoque inteligente" subtitle="Movimentações, alertas e previsões com IA."
        actions={
          <>
            <button className="btn-secondary"><Sparkles size={14} /> Sugestão IA</button>
            <button onClick={load} className="btn-secondary"><RefreshCw size={14} /> Atualizar</button>
          </>
        } />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <KPI icon={Boxes} label="SKUs ativos" value={stats.totalItems} color="from-brand-500 to-brand-700" />
        <KPI icon={Coins} label="Valor em estoque (custo)" value={formatBRL(stats.totalValue)} color="from-emerald-500 to-emerald-700" />
        <KPI icon={AlertCircle} label="Abaixo do mínimo" value={stats.lowCount} color="from-amber-500 to-orange-600" />
        <KPI icon={PackageX} label="Sem estoque" value={stats.zeroCount} color="from-rose-500 to-rose-700" />
      </div>

      <div className="table-wrap overflow-x-auto">
        <table className="table">
          <thead>
            <tr>
              <th>Produto</th><th>Categoria</th><th>Localização</th>
              <th className="text-right">Estoque</th><th className="text-right">Mínimo</th>
              <th className="text-right">Valor (custo)</th><th>Status</th><th></th>
            </tr>
          </thead>
          <tbody>
            {items.map((p) => {
              const status = p.stock <= 0 ? 'zero' : p.stock <= p.min_stock && p.min_stock > 0 ? 'baixo' : 'ok';
              return (
                <tr key={p.id}>
                  <td><div className="font-medium">{p.name}</div><div className="text-xs text-muted font-mono">{p.sku}</div></td>
                  <td><span className="badge-gray">{p.category_name || '-'}</span></td>
                  <td className="text-xs text-muted">{p.location || '-'}</td>
                  <td className="text-right tabular-nums font-semibold">{formatNumber(p.stock, 0)} {p.unit}</td>
                  <td className="text-right tabular-nums text-muted">{formatNumber(p.min_stock, 0)}</td>
                  <td className="text-right tabular-nums">{formatBRL(p.stock * p.cost_price)}</td>
                  <td>
                    {status === 'zero' ? <span className="badge-danger">Sem estoque</span>
                      : status === 'baixo' ? <span className="badge-warning">Baixo</span>
                        : <span className="badge-success">OK</span>}
                  </td>
                  <td className="text-right whitespace-nowrap">
                    <button onClick={() => { setAdjusting(p); setTipo('entrada'); }} className="btn-ghost btn-sm" title="Entrada"><Plus size={13} /></button>
                    <button onClick={() => { setAdjusting(p); setTipo('saida'); }} className="btn-ghost btn-sm" title="Saída"><Minus size={13} /></button>
                    <button onClick={() => { setAdjusting(p); setTipo('ajuste'); }} className="btn-ghost btn-sm" title="Ajuste"><Pencil size={13} /></button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Modal open={!!adjusting} onClose={() => setAdjusting(null)}
        title={`Movimentação — ${adjusting?.name || ''}`}
        footer={
          <>
            <button onClick={() => setAdjusting(null)} className="btn-secondary">Cancelar</button>
            <button onClick={submitAdjust} className="btn-primary">Confirmar</button>
          </>
        }>
        <div className="space-y-3">
          <div className="grid grid-cols-4 gap-2">
            {(['entrada', 'saida', 'ajuste', 'perda'] as const).map((t) => (
              <button key={t} onClick={() => setTipo(t)}
                className={`p-2 rounded-lg border text-sm capitalize ${tipo === t ? 'border-brand-500 bg-brand-500/10' : 'border-app surface-2'}`}>
                {t}
              </button>
            ))}
          </div>
          <label className="block">
            <span className="label">Quantidade {tipo === 'ajuste' ? '(novo total)' : ''}</span>
            <input type="number" step="0.001" className="input mt-1" value={qty} onChange={(e) => setQty(e.target.value)} autoFocus />
          </label>
          <label className="block">
            <span className="label">Motivo / observação</span>
            <input className="input mt-1" value={reason} onChange={(e) => setReason(e.target.value)} />
          </label>
        </div>
      </Modal>
    </div>
  );
}

function KPI({ icon: Icon, label, value, color }: any) {
  return (
    <div className="card card-pad relative overflow-hidden">
      <div className={`absolute -right-6 -top-6 w-24 h-24 rounded-full bg-gradient-to-br ${color} opacity-10`} />
      <div className="flex items-center justify-between">
        <span className="label">{label}</span>
        <div className={`w-9 h-9 rounded-lg bg-gradient-to-br ${color} text-white grid place-items-center`}><Icon size={16} /></div>
      </div>
      <div className="mt-2 text-xl font-bold">{value}</div>
    </div>
  );
}
