'use client';
import { useEffect, useState } from 'react';
import { Plus, FileUp, ShoppingBag, Sparkles } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import EmptyState from '@/components/ui/EmptyState';
import Modal from '@/components/ui/Modal';
import { formatBRL, formatDate } from '@/lib/utils';

export default function PurchasesClient({ suppliers }: { suppliers: any[] }) {
  const [items, setItems] = useState<any[]>([]);
  const [showXml, setShowXml] = useState(false);
  const [xmlText, setXmlText] = useState('');
  const [suggestion, setSuggestion] = useState<any[] | null>(null);

  async function load() {
    const r = await fetch('/api/purchases');
    setItems((await r.json()).items || []);
  }
  useEffect(() => { load(); }, []);

  async function importXml() {
    const r = await fetch('/api/purchases/import-xml', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ xml: xmlText }),
    });
    const j = await r.json();
    if (!r.ok) { alert(j.error || 'Erro'); return; }
    setShowXml(false); setXmlText(''); load();
    alert(`Importado: ${j.items} itens, total ${formatBRL(j.total)}`);
  }

  async function loadSuggestion() {
    const r = await fetch('/api/purchases/suggestion');
    const j = await r.json();
    setSuggestion(j.items || []);
  }

  return (
    <div className="max-w-[1500px] mx-auto">
      <PageHeader title="Compras" subtitle="Importação de XML, sugestão IA de reposição e atualização automática de custo."
        actions={
          <>
            <button onClick={loadSuggestion} className="btn-secondary"><Sparkles size={14} /> Sugestão IA</button>
            <button onClick={() => setShowXml(true)} className="btn-secondary"><FileUp size={14} /> Importar XML</button>
            <button className="btn-primary"><Plus size={14} /> Nova compra</button>
          </>
        } />

      {suggestion && (
        <div className="card card-pad mb-4">
          <h3 className="font-semibold mb-2 flex items-center gap-2"><Sparkles className="text-brand-500" size={16} /> Sugestões inteligentes de reposição</h3>
          {suggestion.length ? (
            <div className="overflow-x-auto">
              <table className="table">
                <thead><tr><th>Produto</th><th className="text-right">Atual</th><th className="text-right">Mínimo</th><th className="text-right">Sugerido</th></tr></thead>
                <tbody>
                  {suggestion.map((p) => (
                    <tr key={p.id}>
                      <td className="font-medium">{p.name}</td>
                      <td className="text-right tabular-nums">{p.stock}</td>
                      <td className="text-right tabular-nums">{p.min_stock}</td>
                      <td className="text-right tabular-nums font-bold text-brand-500">{p.suggested}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="text-sm text-muted">Tudo em ordem por enquanto.</p>}
        </div>
      )}

      {items.length ? (
        <div className="table-wrap overflow-x-auto">
          <table className="table">
            <thead><tr><th>Data</th><th>Número</th><th>Fornecedor</th><th className="text-right">Total</th><th>Status</th></tr></thead>
            <tbody>
              {items.map((p) => (
                <tr key={p.id}>
                  <td>{formatDate(p.created_at, true)}</td>
                  <td className="font-mono text-xs">{p.number || '-'}</td>
                  <td>{p.supplier_name}</td>
                  <td className="text-right tabular-nums font-semibold">{formatBRL(p.total)}</td>
                  <td>
                    {p.status === 'recebida' ? <span className="badge-success">Recebida</span>
                      : p.status === 'pendente' ? <span className="badge-warning">Pendente</span>
                        : <span className="badge-gray">Cancelada</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState icon={ShoppingBag} title="Nenhuma compra registrada"
          description="Importe um XML de NF-e ou cadastre manualmente sua primeira compra." />
      )}

      <Modal open={showXml} onClose={() => setShowXml(false)} title="Importar XML de NF-e"
        size="lg"
        footer={
          <>
            <button onClick={() => setShowXml(false)} className="btn-secondary">Cancelar</button>
            <button onClick={importXml} className="btn-primary" disabled={!xmlText.trim()}>Importar</button>
          </>
        }>
        <div className="space-y-3">
          <p className="text-sm text-muted">
            Cole abaixo o conteúdo do XML da NF-e. Os produtos serão atualizados (custo e estoque) automaticamente; novos produtos serão cadastrados.
          </p>
          <textarea className="input min-h-[260px] font-mono text-xs"
            placeholder="<?xml version='1.0' ?><nfeProc>...</nfeProc>"
            value={xmlText} onChange={(e) => setXmlText(e.target.value)} />
        </div>
      </Modal>
    </div>
  );
}
