'use client';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { formatBRL } from '@/lib/utils';

const COLORS: Record<string, string> = {
  dinheiro: '#10b981', pix: '#06b6d4', debito: '#3366ff',
  credito: '#8b5cf6', voucher: '#f59e0b', fiado: '#ef4444',
};
const LABEL: Record<string, string> = {
  dinheiro: 'Dinheiro', pix: 'PIX', debito: 'Débito',
  credito: 'Crédito', voucher: 'Voucher', fiado: 'Fiado',
};

export default function PaymentMixChart({ data }: { data: Array<{ method: string; total: number }> }) {
  if (!data?.length) {
    return <div className="h-72 grid place-items-center text-sm text-muted">Sem vendas no período.</div>;
  }
  const enriched = data.map((d) => ({ ...d, name: LABEL[d.method] || d.method }));
  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={enriched} dataKey="total" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={2}>
            {enriched.map((d, i) => <Cell key={i} fill={COLORS[d.method] || '#64748b'} />)}
          </Pie>
          <Tooltip
            contentStyle={{ background: 'rgb(17 22 38)', border: '1px solid rgb(36 44 64)', borderRadius: 8, fontSize: 12 }}
            formatter={(v: any) => formatBRL(v)}
          />
        </PieChart>
      </ResponsiveContainer>
      <div className="flex flex-wrap gap-x-3 gap-y-1 justify-center text-xs mt-2">
        {enriched.map((d) => (
          <div key={d.method} className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full" style={{ background: COLORS[d.method] || '#64748b' }} />
            <span className="text-muted">{d.name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
