import PageHeader from '@/components/ui/PageHeader';
import { FileText, ShieldCheck, Cloud, AlertCircle, Settings2 } from 'lucide-react';
import { getDb } from '@/lib/db';
import { formatBRL, formatDate } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export default function FiscalPage() {
  const recent = getDb().prepare(`
    SELECT s.id, s.number, s.total, s.created_at, s.fiscal_doc, s.fiscal_status,
           c.name as customer_name
    FROM sales s LEFT JOIN customers c ON s.customer_id = c.id
    WHERE s.status='finalizada' ORDER BY s.created_at DESC LIMIT 30
  `).all() as any[];

  return (
    <div className="max-w-[1400px] mx-auto">
      <PageHeader title="Fiscal — Notas e Cupons"
        subtitle="NFC-e, NF-e, SAT e MFE preparados. Importação de XML, geração de DANFE e XML de saída."
        actions={<button className="btn-secondary"><Settings2 size={14} /> Configurar certificado</button>} />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <Card icon={FileText} title="NFC-e" subtitle="Cupom fiscal eletrônico"
          status="Pronto p/ configurar" tone="warning" />
        <Card icon={FileText} title="NF-e" subtitle="Nota fiscal eletrônica"
          status="Pronto p/ configurar" tone="warning" />
        <Card icon={ShieldCheck} title="SAT / MFE" subtitle="SP, CE, etc."
          status="Compatível" tone="info" />
        <Card icon={Cloud} title="MDF-e" subtitle="Manifesto de transporte"
          status="Em breve" tone="gray" />
      </div>

      <div className="card card-pad mb-6 border-amber-500/30 bg-amber-500/5">
        <div className="flex items-start gap-3">
          <AlertCircle className="text-amber-500 mt-0.5" size={18} />
          <div>
            <h3 className="font-semibold mb-1">Como ativar a emissão fiscal</h3>
            <ol className="list-decimal list-inside text-sm text-muted space-y-1">
              <li>Acesse <strong>Empresa</strong> e cadastre CNPJ, IE, regime tributário e CSC.</li>
              <li>Faça o upload do certificado digital A1 (.pfx) e informe a senha.</li>
              <li>Em <strong>Configurações &raquo; Fiscal</strong>, escolha o ambiente (homologação/produção).</li>
              <li>No PDV, ative a emissão automática de NFC-e nas vendas.</li>
            </ol>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-pad border-b border-app font-semibold">Vendas recentes</div>
        <div className="overflow-x-auto">
          <table className="table">
            <thead><tr><th>Data</th><th>Nº</th><th>Cliente</th><th className="text-right">Total</th><th>Documento</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {recent.length ? recent.map((s) => (
                <tr key={s.id}>
                  <td>{formatDate(s.created_at, true)}</td>
                  <td className="font-mono text-xs">{s.number || s.id}</td>
                  <td>{s.customer_name || 'Consumidor Final'}</td>
                  <td className="text-right tabular-nums font-semibold">{formatBRL(s.total)}</td>
                  <td className="text-xs">{s.fiscal_doc || '—'}</td>
                  <td>
                    {s.fiscal_status === 'autorizado' ? <span className="badge-success">Autorizado</span>
                      : s.fiscal_status === 'rejeitado' ? <span className="badge-danger">Rejeitado</span>
                        : <span className="badge-gray">Pendente</span>}
                  </td>
                  <td className="text-right whitespace-nowrap">
                    <button className="btn-ghost btn-sm">Emitir NFC-e</button>
                    <button className="btn-ghost btn-sm">DANFE</button>
                  </td>
                </tr>
              )) : (
                <tr><td colSpan={7} className="text-center text-muted py-8">Sem vendas registradas.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function Card({ icon: Icon, title, subtitle, status, tone }: any) {
  const toneCls = tone === 'warning' ? 'badge-warning' : tone === 'info' ? 'badge-info' : 'badge-gray';
  return (
    <div className="card card-pad">
      <div className="flex items-center gap-3 mb-2">
        <div className="w-10 h-10 rounded-lg bg-brand-500/10 grid place-items-center text-brand-500"><Icon size={18} /></div>
        <div>
          <div className="font-semibold">{title}</div>
          <div className="text-xs text-muted">{subtitle}</div>
        </div>
      </div>
      <span className={toneCls}>{status}</span>
    </div>
  );
}
