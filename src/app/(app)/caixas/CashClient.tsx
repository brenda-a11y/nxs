'use client';
import { useEffect, useState } from 'react';
import { Banknote, Plus, Minus, LockOpen, Lock, ArrowDownToLine, ArrowUpFromLine } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import Modal from '@/components/ui/Modal';
import { formatBRL, formatDate, parseBR } from '@/lib/utils';

export default function CashClient() {
  const [registers, setRegisters] = useState<any[]>([]);
  const [opening, setOpening] = useState(false);
  const [name, setName] = useState('Caixa 01');
  const [openAmt, setOpenAmt] = useState('0,00');
  const [movement, setMovement] = useState<{ regId: number; type: 'sangria' | 'suprimento' } | null>(null);
  const [movAmt, setMovAmt] = useState('');
  const [movDesc, setMovDesc] = useState('');
  const [closing, setClosing] = useState<any | null>(null);
  const [closeAmt, setCloseAmt] = useState('');

  async function load() { setRegisters((await (await fetch('/api/cash')).json()).items || []); }
  useEffect(() => { load(); }, []);

  async function openRegister() {
    await fetch('/api/cash/open', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, open_amount: parseBR(openAmt) }),
    });
    setOpening(false); load();
  }
  async function submitMovement() {
    if (!movement || !movAmt) return;
    await fetch('/api/cash/movement', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ register_id: movement.regId, type: movement.type, amount: parseBR(movAmt), description: movDesc }),
    });
    setMovement(null); setMovAmt(''); setMovDesc(''); load();
  }
  async function closeRegister() {
    if (!closing) return;
    await fetch('/api/cash/close', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ register_id: closing.id, close_amount: parseBR(closeAmt) }),
    });
    setClosing(null); setCloseAmt(''); load();
  }

  return (
    <div className="max-w-[1500px] mx-auto">
      <PageHeader title="Caixas" subtitle="Multi-caixa, sangria, suprimento, abertura e fechamento."
        actions={<button onClick={() => setOpening(true)} className="btn-primary"><LockOpen size={14} /> Abrir caixa</button>} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
        {registers.filter((r) => r.status === 'open').map((r) => (
          <div key={r.id} className="card card-pad border-emerald-500/30 bg-emerald-500/5">
            <div className="flex items-center justify-between mb-3">
              <div>
                <div className="font-bold text-lg">{r.name}</div>
                <div className="text-xs text-muted">Aberto em {formatDate(r.opened_at, true)}</div>
              </div>
              <span className="badge-success"><LockOpen size={10} /> Aberto</span>
            </div>
            <div className="grid grid-cols-3 gap-3 mb-3">
              <Stat label="Abertura" v={r.open_amount} />
              <Stat label="Vendas (din.)" v={r.sales_cash || 0} up />
              <Stat label="Saldo esperado" v={r.expected || 0} bold />
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => setMovement({ regId: r.id, type: 'suprimento' })} className="btn-secondary btn-sm">
                <ArrowDownToLine size={12} /> Suprimento
              </button>
              <button onClick={() => setMovement({ regId: r.id, type: 'sangria' })} className="btn-secondary btn-sm">
                <ArrowUpFromLine size={12} /> Sangria
              </button>
              <button onClick={() => { setClosing(r); setCloseAmt(String(r.expected || 0).replace('.', ',')); }} className="btn-danger btn-sm">
                <Lock size={12} /> Fechar caixa
              </button>
            </div>
          </div>
        ))}
        {registers.filter((r) => r.status === 'open').length === 0 && (
          <div className="lg:col-span-2 card card-pad text-center text-muted py-12">
            Nenhum caixa aberto. Abra um caixa para iniciar as vendas no PDV.
          </div>
        )}
      </div>

      <div className="card overflow-hidden">
        <div className="card-pad border-b border-app font-semibold">Histórico</div>
        <div className="overflow-x-auto">
          <table className="table">
            <thead><tr><th>Caixa</th><th>Abertura</th><th>Fechamento</th>
              <th className="text-right">Inicial</th><th className="text-right">Esperado</th>
              <th className="text-right">Apurado</th><th className="text-right">Diferença</th><th>Status</th></tr></thead>
            <tbody>
              {registers.map((r) => {
                const diff = (r.close_amount || 0) - (r.expected_amount || 0);
                return (
                  <tr key={r.id}>
                    <td className="font-medium">{r.name}</td>
                    <td>{formatDate(r.opened_at, true)}</td>
                    <td>{r.closed_at ? formatDate(r.closed_at, true) : '-'}</td>
                    <td className="text-right tabular-nums">{formatBRL(r.open_amount)}</td>
                    <td className="text-right tabular-nums">{formatBRL(r.expected_amount || 0)}</td>
                    <td className="text-right tabular-nums">{formatBRL(r.close_amount || 0)}</td>
                    <td className={`text-right tabular-nums ${diff < 0 ? 'text-rose-500' : diff > 0 ? 'text-emerald-500' : ''}`}>
                      {r.close_amount ? formatBRL(diff) : '-'}
                    </td>
                    <td>
                      {r.status === 'open' ? <span className="badge-success">Aberto</span> : <span className="badge-gray">Fechado</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={opening} onClose={() => setOpening(false)} title="Abrir caixa"
        footer={<><button onClick={() => setOpening(false)} className="btn-secondary">Cancelar</button><button onClick={openRegister} className="btn-primary">Abrir</button></>}>
        <div className="space-y-3">
          <label className="block"><span className="label">Nome do caixa</span>
            <input className="input mt-1" value={name} onChange={(e) => setName(e.target.value)} /></label>
          <label className="block"><span className="label">Valor inicial (R$)</span>
            <input className="input mt-1" inputMode="decimal" value={openAmt} onChange={(e) => setOpenAmt(e.target.value)} /></label>
        </div>
      </Modal>

      <Modal open={!!movement} onClose={() => setMovement(null)}
        title={movement?.type === 'suprimento' ? 'Suprimento (entrada)' : 'Sangria (retirada)'}
        footer={<><button onClick={() => setMovement(null)} className="btn-secondary">Cancelar</button><button onClick={submitMovement} className="btn-primary">Confirmar</button></>}>
        <div className="space-y-3">
          <label className="block"><span className="label">Valor (R$)</span>
            <input className="input mt-1" inputMode="decimal" value={movAmt} onChange={(e) => setMovAmt(e.target.value)} autoFocus /></label>
          <label className="block"><span className="label">Descrição</span>
            <input className="input mt-1" value={movDesc} onChange={(e) => setMovDesc(e.target.value)} /></label>
        </div>
      </Modal>

      <Modal open={!!closing} onClose={() => setClosing(null)} title={`Fechar ${closing?.name || ''}`}
        footer={<><button onClick={() => setClosing(null)} className="btn-secondary">Cancelar</button><button onClick={closeRegister} className="btn-danger">Fechar caixa</button></>}>
        <div className="space-y-3">
          <div className="surface-2 border border-app rounded-lg p-3 text-sm">
            <div className="flex justify-between"><span>Esperado:</span><strong>{formatBRL(closing?.expected || 0)}</strong></div>
          </div>
          <label className="block"><span className="label">Valor apurado em caixa (R$)</span>
            <input className="input mt-1" inputMode="decimal" value={closeAmt} onChange={(e) => setCloseAmt(e.target.value)} autoFocus /></label>
        </div>
      </Modal>
    </div>
  );
}

function Stat({ label, v, up, bold }: any) {
  return (
    <div className="surface-2 border border-app rounded-lg p-2">
      <div className="text-[10px] uppercase text-muted">{label}</div>
      <div className={`tabular-nums ${bold ? 'font-bold text-lg' : 'text-sm'} ${up ? 'text-emerald-500' : ''}`}>{formatBRL(v)}</div>
    </div>
  );
}
