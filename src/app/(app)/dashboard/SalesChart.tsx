'use client';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from 'recharts';
import { formatBRL } from '@/lib/utils';

export default function SalesChart({ data }: { data: Array<{ day: string; total: number }> }) {
  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="g1" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#3366ff" stopOpacity={0.6} />
              <stop offset="100%" stopColor="#3366ff" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgb(148 163 184 / 0.18)" vertical={false} />
          <XAxis dataKey="day" tick={{ fontSize: 11 }} stroke="rgb(148 163 184)" />
          <YAxis tick={{ fontSize: 11 }} stroke="rgb(148 163 184)" tickFormatter={(v) => `R$${(v / 1000).toFixed(0)}k`} />
          <Tooltip
            contentStyle={{ background: 'rgb(17 22 38)', border: '1px solid rgb(36 44 64)', borderRadius: 8, fontSize: 12 }}
            formatter={(v: any) => [formatBRL(v), 'Vendas']}
          />
          <Area type="monotone" dataKey="total" stroke="#3366ff" strokeWidth={2} fill="url(#g1)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
