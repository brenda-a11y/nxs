'use client';
import { TrendingUp, TrendingDown, ShoppingCart, Receipt, Wallet, Sparkles, AlertTriangle, BadgeDollarSign } from 'lucide-react';
import { formatBRL } from '@/lib/utils';

export default function KpiGrid({ data }: { data: any }) {
  const todayVal = data.todaySales.total as number;
  const yest = data.yesterdayTotal as number;
  const diff = yest > 0 ? ((todayVal / yest) - 1) * 100 : 0;
  const cards = [
    {
      label: 'Vendas hoje', value: formatBRL(todayVal), icon: ShoppingCart,
      trend: yest > 0 ? `${diff >= 0 ? '+' : ''}${diff.toFixed(1)}% vs ontem` : `${data.todaySales.count} venda(s)`,
      up: diff >= 0, color: 'from-brand-500 to-brand-700',
    },
    {
      label: 'Vendas no mês', value: formatBRL(data.monthSales.total), icon: Receipt,
      trend: `${data.monthSales.count} venda(s)`, up: true, color: 'from-emerald-500 to-emerald-700',
    },
    {
      label: 'Ticket médio (hoje)', value: formatBRL(data.ticket), icon: BadgeDollarSign,
      trend: 'Por venda', up: true, color: 'from-purple-500 to-purple-700',
    },
    {
      label: 'Lucro estimado (mês)', value: formatBRL(data.estimatedProfit), icon: Sparkles,
      trend: 'Margem bruta', up: data.estimatedProfit >= 0, color: 'from-amber-500 to-orange-600',
    },
    {
      label: 'A receber', value: formatBRL(data.receivable), icon: Wallet,
      trend: data.overdueCount > 0 ? `${data.overdueCount} em atraso` : 'em dia',
      up: data.overdueCount === 0, color: 'from-cyan-500 to-cyan-700',
    },
    {
      label: 'A pagar', value: formatBRL(data.payable), icon: AlertTriangle,
      trend: 'Contas pendentes', up: false, color: 'from-rose-500 to-rose-700',
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
      {cards.map((c) => (
        <div key={c.label} className="card card-pad relative overflow-hidden group">
          <div className={`absolute -right-6 -top-6 w-24 h-24 rounded-full bg-gradient-to-br ${c.color} opacity-10 group-hover:opacity-20 transition`} />
          <div className="flex items-center justify-between">
            <span className="label">{c.label}</span>
            <div className={`w-9 h-9 rounded-lg bg-gradient-to-br ${c.color} text-white grid place-items-center shadow-sm`}>
              <c.icon size={16} />
            </div>
          </div>
          <div className="mt-3 text-xl font-bold tracking-tight">{c.value}</div>
          <div className={`mt-1 text-xs flex items-center gap-1 ${c.up ? 'text-emerald-500' : 'text-rose-500'}`}>
            {c.up ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
            <span>{c.trend}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
