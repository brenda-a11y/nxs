'use client';
import { useEffect, useRef, useState } from 'react';
import { Banknote, CreditCard, QrCode, Wallet2, Ticket, Receipt, X, Plus, Trash2, Copy, CheckCircle2, Loader2 } from 'lucide-react';
import { formatBRL, parseBR, cn } from '@/lib/utils';

export type Method = 'dinheiro' | 'pix' | 'debito' | 'credito' | 'voucher' | 'fiado';
export interface PaymentEntry {
  id: string; method: Method; amount: number; installments?: number;
}

const METHODS: Array<{ id: Method; label: string; icon: any; color: string }> = [
  { id: 'dinheiro', label: 'Dinheiro', icon: Banknote, color: 'bg-emerald-500' },
  { id: 'pix', label: 'PIX', icon: QrCode, color: 'bg-cyan-500' },
  { id: 'debito', label: 'Débito', icon: CreditCard, color: 'bg-brand-500' },
  { id: 'credito', label: 'Crédito', icon: CreditCard, color: 'bg-purple-500' },
  { id: 'voucher', label: 'Voucher', icon: Ticket, color: 'bg-amber-500' },
  { id: 'fiado', label: 'Fiado', icon: Wallet2, color: 'bg-rose-500' },
];

export default function PaymentModal({
  total, onClose, onConfirm,
}: {
  total: number; onClose: () => void; onConfirm: (payments: PaymentEntry[]) => void;
}) {
  const [payments, setPayments] = useState<PaymentEntry[]>([]);
  const [method, setMethod] = useState<Method>('dinheiro');
  const [amount, setAmount] = useState('');
  const [installments, setInstallments] = useState(1);
  const [pixCharge, setPixCharge] = useState<{ id: number; brcode: string; qr: string; amount: number } | null>(null);
  const [pixStatus, setPixStatus] = useState<'pendente' | 'pago' | 'expirado'>('pendente');
  const [pixLoading, setPixLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const pollRef = useRef<any>(null);

  const paid = payments.reduce((s, p) => s + p.amount, 0);
  const remaining = Math.max(0, total - paid);
  const change = Math.max(0, paid - total);

  function add() {
    const v = amount ? parseBR(amount) : remaining;
    if (v <= 0) return;
    setPayments((p) => [...p, {
      id: crypto.randomUUID(), method, amount: v,
      installments: method === 'credito' ? installments : 1,
    }]);
    setAmount('');
  }
  function remove(id: string) { setPayments((p) => p.filter((x) => x.id !== id)); }
  function confirm() {
    if (paid < total - 0.01) return;
    onConfirm(payments);
  }

  async function startPix() {
    const v = amount ? parseBR(amount) : remaining;
    if (v <= 0) return;
    setPixLoading(true);
    try {
      const r = await fetch('/api/pix/generate', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: v, reference: 'Venda PDV' }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setPixCharge({ id: j.id, brcode: j.brcode, qr: j.qr, amount: v });
      setPixStatus('pendente');
    } catch (e: any) {
      alert('Erro ao gerar PIX: ' + e.message);
    } finally { setPixLoading(false); }
  }

  useEffect(() => {
    if (!pixCharge || pixStatus !== 'pendente') return;
    pollRef.current = setInterval(async () => {
      const r = await fetch('/api/pix/status/' + pixCharge.id);
      const j = await r.json();
      if (j.status === 'pago') {
        setPixStatus('pago');
        clearInterval(pollRef.current);
        setPayments((p) => [...p, { id: crypto.randomUUID(), method: 'pix', amount: pixCharge.amount }]);
        setTimeout(() => setPixCharge(null), 1500);
      }
    }, 2500);
    return () => clearInterval(pollRef.current);
  }, [pixCharge, pixStatus]);

  async function fakeApprove() {
    if (!pixCharge) return;
    await fetch('/api/pix/confirm/' + pixCharge.id, { method: 'POST' });
  }

  function copyBrcode() {
    if (!pixCharge) return;
    navigator.clipboard.writeText(pixCharge.brcode);
    setCopied(true); setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="fixed inset-0 z-30 bg-black/70 grid place-items-center p-4 animate-fade-in" onClick={onClose}>
      <div className="card w-full max-w-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="card-pad border-b border-app flex items-center gap-3">
          <Receipt className="text-brand-500" />
          <h3 className="font-semibold text-lg">Pagamento</h3>
          <div className="ml-auto text-right">
            <div className="text-xs text-muted">Total da venda</div>
            <div className="text-2xl font-bold text-brand-500 tabular-nums">{formatBRL(total)}</div>
          </div>
          <button onClick={onClose} className="btn-ghost"><X size={16} /></button>
        </div>

        {pixCharge ? (
          <div className="card-pad space-y-4">
            {pixStatus === 'pago' ? (
              <div className="text-center py-6 space-y-3">
                <div className="w-20 h-20 mx-auto rounded-full bg-emerald-500/10 grid place-items-center">
                  <CheckCircle2 className="text-emerald-500" size={48} />
                </div>
                <h3 className="text-2xl font-bold text-emerald-500">Pagamento aprovado!</h3>
                <p className="text-sm text-muted">PIX de {formatBRL(pixCharge.amount)} confirmado.</p>
              </div>
            ) : (
              <>
                <div className="text-center">
                  <div className="text-xs text-muted">Aguardando pagamento</div>
                  <div className="text-3xl font-bold text-brand-500 tabular-nums">{formatBRL(pixCharge.amount)}</div>
                </div>
                <div className="grid place-items-center">
                  <div className="bg-white p-3 rounded-xl">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={pixCharge.qr} alt="QR Code PIX" width={260} height={260} />
                  </div>
                </div>
                <div className="flex items-center gap-2 surface-2 border border-app rounded-lg px-3 py-2 text-xs">
                  <code className="flex-1 truncate font-mono">{pixCharge.brcode}</code>
                  <button onClick={copyBrcode} className="btn-ghost btn-sm">
                    {copied ? <CheckCircle2 size={14} className="text-emerald-500" /> : <Copy size={14} />}
                    {copied ? 'Copiado' : 'Copiar'}
                  </button>
                </div>
                <div className="text-xs text-muted text-center flex items-center justify-center gap-2">
                  <Loader2 size={12} className="animate-spin" />
                  Verificando pagamento automaticamente a cada 2,5s…
                </div>
                <div className="flex gap-2">
                  <button onClick={() => setPixCharge(null)} className="btn-secondary flex-1">Cancelar</button>
                  <button onClick={fakeApprove} className="btn-success flex-1" title="Em produção: o gateway confirma via webhook">
                    <CheckCircle2 size={14} /> Já recebi (confirmar)
                  </button>
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="card-pad space-y-4">
            <div className="grid grid-cols-3 gap-2">
              {METHODS.map((m) => {
                const active = method === m.id;
                return (
                  <button key={m.id} onClick={() => setMethod(m.id)}
                    className={cn(
                      'p-3 rounded-lg border transition flex flex-col items-center gap-1',
                      active ? 'border-brand-500 ring-2 ring-brand-500/30 surface-2' : 'border-app surface-2 hover:border-brand-500/50',
                    )}>
                    <div className={cn('w-9 h-9 rounded-lg text-white grid place-items-center', m.color)}>
                      <m.icon size={16} />
                    </div>
                    <span className="text-xs font-medium">{m.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-end">
              <label className="sm:col-span-2 block">
                <span className="label">Valor (em branco = restante)</span>
                <input type="text" className="input mt-1 text-lg font-semibold" inputMode="decimal"
                  placeholder={formatBRL(remaining).replace('R$', '').trim()}
                  value={amount} onChange={(e) => setAmount(e.target.value)} autoFocus />
              </label>
              {method === 'credito' && (
                <label className="block">
                  <span className="label">Parcelas</span>
                  <select className="input mt-1" value={installments} onChange={(e) => setInstallments(Number(e.target.value))}>
                    {[1, 2, 3, 4, 5, 6, 10, 12].map((n) => <option key={n} value={n}>{n}x</option>)}
                  </select>
                </label>
              )}
              {method === 'pix' ? (
                <button onClick={startPix} disabled={pixLoading} className="btn-primary sm:col-span-1">
                  {pixLoading ? <Loader2 size={14} className="animate-spin" /> : <QrCode size={14} />} Gerar QR
                </button>
              ) : (
                <button onClick={add} className="btn-secondary sm:col-span-1">
                  <Plus size={14} /> Adicionar
                </button>
              )}
            </div>

            {payments.length > 0 && (
              <ul className="space-y-1.5">
                {payments.map((p) => {
                  const m = METHODS.find((x) => x.id === p.method)!;
                  return (
                    <li key={p.id} className="flex items-center gap-3 surface-2 border border-app rounded-lg px-3 py-2">
                      <div className={cn('w-7 h-7 rounded text-white grid place-items-center', m.color)}>
                        <m.icon size={14} />
                      </div>
                      <span className="text-sm font-medium flex-1">
                        {m.label}{p.installments && p.installments > 1 ? ` ${p.installments}x` : ''}
                      </span>
                      <span className="font-semibold tabular-nums">{formatBRL(p.amount)}</span>
                      <button onClick={() => remove(p.id)} className="p-1 text-rose-500 hover:bg-rose-500/10 rounded">
                        <Trash2 size={14} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="grid grid-cols-3 gap-3 surface-2 rounded-lg p-3">
              <div><div className="label">Pago</div><div className="font-bold tabular-nums">{formatBRL(paid)}</div></div>
              <div><div className="label">Restante</div><div className={cn('font-bold tabular-nums', remaining > 0 ? 'text-rose-500' : 'text-emerald-500')}>{formatBRL(remaining)}</div></div>
              <div><div className="label">Troco</div><div className="font-bold tabular-nums text-emerald-500">{formatBRL(change)}</div></div>
            </div>

            <div className="flex gap-2">
              <button onClick={onClose} className="btn-secondary flex-1">Cancelar</button>
              <button onClick={confirm} disabled={paid < total - 0.01} className="btn-success flex-1 btn-lg font-bold">
                <Receipt size={16} /> Confirmar pagamento
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
