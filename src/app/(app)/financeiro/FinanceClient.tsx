'use client';
import { useEffect, useState } from 'react';
import { Plus, Wallet, TrendingDown, TrendingUp, Calendar, BarChart3, Check } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import EmptyState from '@/components/ui/EmptyState';
import Modal from '@/components/ui/Modal';
import { formatBRL, formatDate, todayISO, cn } from '@/lib/utils';

const TABS = [
  { id: 'pagar' as const, label: 'A pagar', icon: TrendingDown, color: 'text-rose-500' },
  { id: 'receber' as const, label: 'A receber', icon: TrendingUp, color: 'text-emerald-500' },
  { id: 'fluxo' as const, label: 'Fluxo de caixa', icon: BarChart3, color: 'text-brand-500' },
  { id: 'dre' as const, label: 'DRE', icon: Calendar, color: 'text-amber-500' },
];

export default function FinanceClient() {
  const [tab, setTab] = useState<'pagar' | 'receber' | 'fluxo' | 'dre'>('pagar');
  const [items, setItems] = useState<any[]>([]);
  const [editing, setEditing] = useState<any | null>(null);
  const [summary, setSummary] = useState<any>({});

  async function load() {
    if (tab === 'fluxo' || tab === 'dre') {
      const r = await fetch('/api/finance/summary');
      setSummary(await r.json());
    } else {
      const r = await fetch('/api/finance?type=' + tab);
      setItems((await r.json()).items || []);
    }
  }
  useEffect(() => { load(); }, [tab]);

  async function save() {
    if (!editing?.description || !editing.amount || !editing.due_date) return;
    const url = editing.id ? `/api/finance/${editing.id}` : '/api/finance';
    await fetch(url, {
      method: editing.id ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...editing, type: tab === 'receber' ? 'receber' : 'pagar' }),
    });
    setEditing(null); load();
  }
  async function pay(id: number) {
    await fetch(`/api/finance/${id}/pay`, { method: 'POST' });
    load();
  }

  return (
    <div className="max-w-[1500px] mx-auto">
      <PageHeader title="Financeiro" subtitle="Contas a pagar, contas a receber, fluxo de caixa e DRE."
        actions={
          (tab === 'pagar' || tab === 'receber') && (
            <button onClick={() => setEditing({ description: '', amount: 0, due_date: todayISO() })} className="btn-primary">
              <Plus size={14} /> Nova conta
            </button>
          )
        } />

      <div className="flex gap-1 mb-4 border-b border-app">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={cn('px-4 py-2 text-sm font-medium border-b-2 -mb-px flex items-center gap-2',
              tab === t.id ? 'border-brand-500 text-brand-500' : 'border-transparent text-muted hover:text-current')}>
            <t.icon size={14} className={t.color} /> {t.label}
          </button>
        ))}
      </div>

      {(tab === 'pagar' || tab === 'receber') && (
        items.length ? (
          <div className="table-wrap overflow-x-auto">
            <table className="table">
              <thead><tr>
                <th>Descrição</th><th>Categoria</th><th>Vencimento</th>
                <th className="text-right">Valor</th><th>Status</th><th></th>
              </tr></thead>
              <tbody>
                {items.map((e) => (
                  <tr key={e.id}>
                    <td className="font-medium">{e.description}</td>
                    <td><span className="badge-gray">{e.category || '-'}</span></td>
                    <td>{formatDate(e.due_date)}</td>
                    <td className="text-right tabular-nums font-semibold">{formatBRL(e.amount)}</td>
                    <td>
                      {e.status === 'pago' ? <span className="badge-success">Pago</span>
                        : e.status === 'atrasado' ? <span className="badge-danger">Atrasado</span>
                          : <span className="badge-warning">Pendente</span>}
                    </td>
                    <td className="text-right whitespace-nowrap">
                      {e.status !== 'pago' && (
                        <button onClick={() => pay(e.id)} className="btn-success btn-sm"><Check size={12} /> Quitar</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState icon={Wallet} title="Sem lançamentos"
            description={`Nenhuma conta ${tab === 'pagar' ? 'a pagar' : 'a receber'} registrada.`} />
        )
      )}

      {tab === 'fluxo' && <CashFlowView summary={summary} />}
      {tab === 'dre' && <DREView summary={summary} />}

      <Modal open={!!editing} onClose={() => setEditing(null)}
        title={editing?.id ? 'Editar lançamento' : `Nova conta ${tab === 'receber' ? 'a receber' : 'a pagar'}`}
        footer={<><button onClick={() => setEditing(null)} className="btn-secondary">Cancelar</button><button onClick={save} className="btn-primary">Salvar</button></>}>
        {editing && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <label className="block md:col-span-2"><span className="label">Descrição *</span>
              <input className="input mt-1" value={editing.description || ''} onChange={(e) => setEditing({ ...editing, description: e.target.value })} /></label>
            <label className="block"><span className="label">Categoria</span>
              <select className="input mt-1" value={editing.category || ''} onChange={(e) => setEditing({ ...editing, category: e.target.value })}>
                <option value="">—</option>
                {tab === 'pagar' ? (
                  <>
                    <option>Aluguel</option><option>Energia</option><option>Água</option>
                    <option>Internet</option><option>Fornecedores</option><option>Folha</option>
                    <option>Impostos</option><option>Outros</option>
                  </>
                ) : (
                  <>
                    <option>Vendas</option><option>Recebimento Fiado</option><option>Outros</option>
                  </>
                )}
              </select></label>
            <label className="block"><span className="label">Vencimento *</span>
              <input type="date" className="input mt-1" value={editing.due_date || ''} onChange={(e) => setEditing({ ...editing, due_date: e.target.value })} /></label>
            <label className="block"><span className="label">Valor (R$) *</span>
              <input type="number" step="0.01" className="input mt-1" value={editing.amount || ''} onChange={(e) => setEditing({ ...editing, amount: Number(e.target.value) })} /></label>
            <label className="block"><span className="label">Referência</span>
              <input className="input mt-1" value={editing.reference || ''} onChange={(e) => setEditing({ ...editing, reference: e.target.value })} /></label>
            <label className="block md:col-span-2"><span className="label">Notas</span>
              <textarea rows={2} className="input mt-1" value={editing.notes || ''} onChange={(e) => setEditing({ ...editing, notes: e.target.value })} /></label>
          </div>
        )}
      </Modal>
    </div>
  );
}

function CashFlowView({ summary }: { summary: any }) {
  if (!summary?.flow) return <div className="card card-pad text-sm text-muted">Carregando…</div>;
  return (
    <div className="card card-pad">
      <h3 className="font-semibold mb-3">Fluxo de caixa — próximos 30 dias</h3>
      <div className="overflow-x-auto">
        <table className="table">
          <thead><tr><th>Data</th><th className="text-right">Entradas</th><th className="text-right">Saídas</th><th className="text-right">Saldo</th></tr></thead>
          <tbody>
            {summary.flow.map((d: any) => (
              <tr key={d.date}>
                <td>{formatDate(d.date)}</td>
                <td className="text-right tabular-nums text-emerald-500">{formatBRL(d.income)}</td>
                <td className="text-right tabular-nums text-rose-500">{formatBRL(d.expense)}</td>
                <td className={`text-right tabular-nums font-semibold ${d.balance >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>{formatBRL(d.balance)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function DREView({ summary }: { summary: any }) {
  if (!summary?.dre) return <div className="card card-pad text-sm text-muted">Carregando…</div>;
  const d = summary.dre;
  return (
    <div className="card card-pad max-w-2xl">
      <h3 className="font-semibold mb-3">DRE — Mês atual</h3>
      <table className="w-full text-sm">
        <tbody>
          <Row label="(=) Receita Bruta" v={d.revenue} bold />
          <Row label="(-) Custo de Mercadorias" v={-d.cogs} />
          <Row label="(=) Lucro Bruto" v={d.gross} bold up={d.gross >= 0} />
          <Row label="(-) Despesas Operacionais" v={-d.expenses} />
          <Row label="(=) Resultado Operacional" v={d.operating} bold up={d.operating >= 0} />
          <Row label="(-) Impostos sobre vendas (estimado)" v={-d.taxes} />
          <Row label="(=) Lucro Líquido" v={d.net} bold up={d.net >= 0} big />
        </tbody>
      </table>
      <div className="text-xs text-muted mt-3">Margem líquida: {d.revenue > 0 ? ((d.net / d.revenue) * 100).toFixed(1) : 0}%</div>
    </div>
  );
}

function Row({ label, v, bold, up, big }: any) {
  return (
    <tr className="border-b border-app last:border-0">
      <td className={`py-2 ${bold ? 'font-semibold' : ''} ${big ? 'text-base' : ''}`}>{label}</td>
      <td className={`py-2 text-right tabular-nums ${bold ? 'font-bold' : ''} ${big ? 'text-lg' : ''} ${up === undefined ? '' : up ? 'text-emerald-500' : 'text-rose-500'}`}>
        {formatBRL(v)}
      </td>
    </tr>
  );
}
