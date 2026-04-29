'use client';
import { useEffect, useState } from 'react';
import { BarChart3, Download, FileSpreadsheet, FileText } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import { formatBRL, formatNumber, todayISO } from '@/lib/utils';
import { cn } from '@/lib/utils';

const REPORTS = [
  { id: 'vendas', label: 'Vendas por período' },
  { id: 'operador', label: 'Vendas por operador' },
  { id: 'produto', label: 'Vendas por produto' },
  { id: 'categoria', label: 'Vendas por categoria' },
  { id: 'lucro', label: 'Lucro por produto' },
  { id: 'estoque', label: 'Estoque atual' },
  { id: 'abc', label: 'Curva ABC' },
  { id: 'clientes', label: 'Clientes ativos' },
];

export default function ReportsClient() {
  const [report, setReport] = useState('vendas');
  const [from, setFrom] = useState(() => {
    const d = new Date(); d.setDate(d.getDate() - 30); return d.toISOString().slice(0, 10);
  });
  const [to, setTo] = useState(todayISO());
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);

  async function run() {
    setLoading(true);
    const r = await fetch(`/api/reports?type=${report}&from=${from}&to=${to}`);
    setData(await r.json()); setLoading(false);
  }
  useEffect(() => { run(); }, [report]);

  function exportCsv() {
    if (!data?.rows) return;
    const cols = data.columns as string[];
    const csv = [cols.join(';'), ...data.rows.map((r: any) => cols.map((c) => r[c] ?? '').join(';'))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `${report}-${from}-${to}.csv`;
    a.click(); URL.revokeObjectURL(url);
  }

  function exportPrint() { window.print(); }

  return (
    <div className="max-w-[1500px] mx-auto">
      <PageHeader title="Relatórios" subtitle="Análises detalhadas com exportação para Excel/CSV e PDF."
        actions={
          <>
            <button onClick={exportCsv} className="btn-secondary" disabled={!data?.rows?.length}>
              <FileSpreadsheet size={14} /> Excel/CSV
            </button>
            <button onClick={exportPrint} className="btn-secondary" disabled={!data?.rows?.length}>
              <FileText size={14} /> PDF / Imprimir
            </button>
          </>
        } />

      <div className="grid grid-cols-12 gap-4">
        <aside className="col-span-12 lg:col-span-3">
          <div className="card overflow-hidden">
            <div className="card-pad border-b border-app font-semibold text-sm">Tipos de relatório</div>
            <ul>
              {REPORTS.map((r) => (
                <li key={r.id}>
                  <button onClick={() => setReport(r.id)}
                    className={cn('w-full text-left px-4 py-2.5 text-sm border-b border-app last:border-0 hover:surface-2 flex items-center gap-2',
                      report === r.id && 'bg-brand-500/10 text-brand-500 font-medium')}>
                    <BarChart3 size={14} /> {r.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </aside>
        <section className="col-span-12 lg:col-span-9">
          <div className="card card-pad mb-4 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <label className="block"><span className="label">De</span>
              <input type="date" className="input mt-1" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
            <label className="block"><span className="label">Até</span>
              <input type="date" className="input mt-1" value={to} onChange={(e) => setTo(e.target.value)} /></label>
            <button onClick={run} className="btn-primary"><BarChart3 size={14} /> Gerar</button>
          </div>

          <div className="card overflow-hidden">
            <div className="card-pad border-b border-app flex items-center justify-between">
              <div className="font-semibold">{REPORTS.find((r) => r.id === report)?.label}</div>
              {data?.summary && (
                <div className="text-xs text-muted">
                  {data.summary.label}: <span className="text-brand-500 font-semibold">{data.summary.value}</span>
                </div>
              )}
            </div>
            {loading ? <div className="p-12 text-center text-muted">Carregando…</div> :
              data?.rows?.length ? (
                <div className="overflow-x-auto">
                  <table className="table">
                    <thead><tr>{data.columns.map((c: string) => <th key={c}>{c}</th>)}</tr></thead>
                    <tbody>
                      {data.rows.map((row: any, i: number) => (
                        <tr key={i}>
                          {data.columns.map((c: string) => (
                            <td key={c} className={typeof row[c] === 'number' ? 'text-right tabular-nums' : ''}>
                              {typeof row[c] === 'number' && /R\$|valor|total|preço|custo|lucro/i.test(c)
                                ? formatBRL(row[c])
                                : typeof row[c] === 'number' ? formatNumber(row[c], 2) : (row[c] ?? '-')}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : <div className="p-12 text-center text-muted text-sm">Sem dados para o período.</div>
            }
          </div>
        </section>
      </div>
    </div>
  );
}
