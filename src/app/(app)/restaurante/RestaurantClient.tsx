'use client';
import { useEffect, useState } from 'react';
import { Plus, UtensilsCrossed, QrCode, Printer, Receipt, X, Search, ExternalLink, Copy } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import EmptyState from '@/components/ui/EmptyState';
import Modal from '@/components/ui/Modal';
import { formatBRL, cn } from '@/lib/utils';

const STATUS_COLOR: Record<string, string> = {
  livre: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-500',
  ocupada: 'border-amber-500/40 bg-amber-500/10 text-amber-500',
  reservada: 'border-brand-500/40 bg-brand-500/10 text-brand-500',
  fechando: 'border-purple-500/40 bg-purple-500/10 text-purple-500',
};

export default function RestaurantClient() {
  const [tables, setTables] = useState<any[]>([]);
  const [selected, setSelected] = useState<any | null>(null);
  const [order, setOrder] = useState<any | null>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [showNewTable, setShowNewTable] = useState(false);
  const [tableNum, setTableNum] = useState('');
  const [tableArea, setTableArea] = useState('Salão');
  const [qrTable, setQrTable] = useState<any | null>(null);

  async function load() { setTables((await (await fetch('/api/tables')).json()).items || []); }
  useEffect(() => { load(); fetch('/api/products?active=1&limit=100').then(r => r.json()).then(d => setProducts(d.items || [])); }, []);

  async function open(table: any) {
    setSelected(table);
    if (table.current_order_id) {
      const r = await fetch('/api/orders/' + table.current_order_id);
      setOrder((await r.json()).order);
    } else {
      const r = await fetch('/api/orders', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ table_id: table.id, type: 'mesa' }),
      });
      const j = await r.json();
      setOrder(j.order); load();
    }
  }

  async function addItem(p: any) {
    if (!order) return;
    await fetch('/api/orders/' + order.id + '/items', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ product_id: p.id, quantity: 1, unit_price: p.sale_price }),
    });
    open(selected!);
  }

  async function closeOrder() {
    if (!order) return;
    if (!confirm(`Fechar comanda da mesa ${selected.number}?`)) return;
    await fetch('/api/orders/' + order.id + '/close', { method: 'POST' });
    setSelected(null); setOrder(null); load();
  }

  async function createTable() {
    await fetch('/api/tables', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ number: tableNum, area: tableArea }),
    });
    setShowNewTable(false); setTableNum(''); load();
  }

  return (
    <div className="max-w-[1500px] mx-auto">
      <PageHeader title="Mesas e Comandas" subtitle="Pedidos por mesa, cardápio digital com QR Code, impressão por setor."
        actions={
          <button onClick={() => setShowNewTable(true)} className="btn-primary"><Plus size={14} /> Nova mesa</button>
        } />

      {tables.length ? (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-3">
          {tables.map((t) => (
            <div key={t.id} className={cn(
              'aspect-square rounded-xl border-2 p-3 relative flex flex-col items-center justify-center transition hover:scale-[1.03]',
              STATUS_COLOR[t.status] || STATUS_COLOR.livre,
            )}>
              <button onClick={() => setQrTable(t)} className="absolute top-1 right-1 p-1 rounded hover:bg-black/10" title="QR Cardápio">
                <QrCode size={14} />
              </button>
              <button onClick={() => open(t)} className="flex-1 flex flex-col items-center justify-center w-full">
                <UtensilsCrossed size={24} />
                <div className="font-bold text-2xl mt-1">{t.number}</div>
                <div className="text-xs uppercase tracking-wider opacity-80">{t.status}</div>
                {t.area && <div className="text-[10px] opacity-60 mt-1">{t.area}</div>}
              </button>
              {t.call_waiter ? <span className="absolute -top-1 -left-1 w-3 h-3 bg-rose-500 rounded-full animate-pulse" /> : null}
            </div>
          ))}
        </div>
      ) : (
        <EmptyState icon={UtensilsCrossed} title="Nenhuma mesa cadastrada"
          description="Cadastre as mesas do seu salão para começar a usar o módulo."
          action={<button onClick={() => setShowNewTable(true)} className="btn-primary"><Plus size={14} /> Cadastrar mesa</button>} />
      )}

      <Modal open={!!selected && !!order} onClose={() => { setSelected(null); setOrder(null); }}
        title={`Mesa ${selected?.number} — Comanda #${order?.id || ''}`}
        size="2xl"
        footer={
          <>
            <button onClick={() => { setSelected(null); setOrder(null); }} className="btn-secondary">Fechar janela</button>
            <button className="btn-secondary"><Printer size={14} /> Imprimir</button>
            <button onClick={closeOrder} className="btn-success" disabled={!order?.items?.length}>
              <Receipt size={14} /> Fechar comanda
            </button>
          </>
        }>
        {order && (
          <div className="grid grid-cols-12 gap-4">
            <section className="col-span-12 md:col-span-7">
              <h4 className="text-sm font-semibold mb-2">Itens</h4>
              {order.items?.length ? (
                <ul className="divide-y divide-app surface-2 border border-app rounded-lg">
                  {order.items.map((it: any) => (
                    <li key={it.id} className="px-3 py-2 flex items-center gap-3">
                      <div className="flex-1">
                        <div className="text-sm font-medium">{it.product_name}</div>
                        <div className="text-xs text-muted">{it.quantity} × {formatBRL(it.unit_price)}</div>
                      </div>
                      <div className="font-semibold tabular-nums">{formatBRL(it.total)}</div>
                    </li>
                  ))}
                </ul>
              ) : <div className="text-sm text-muted py-8 text-center">Nenhum item adicionado.</div>}
              <div className="surface-2 border border-app rounded-lg p-3 mt-3 flex justify-between text-lg font-bold">
                <span>Total</span><span className="text-brand-500">{formatBRL(order.total || 0)}</span>
              </div>
            </section>
            <section className="col-span-12 md:col-span-5">
              <h4 className="text-sm font-semibold mb-2">Adicionar produto</h4>
              <div className="grid grid-cols-2 gap-2 max-h-96 overflow-y-auto">
                {products.map((p) => (
                  <button key={p.id} onClick={() => addItem(p)}
                    className="text-left p-2 rounded border border-app surface-2 hover:border-brand-500 transition">
                    <div className="text-xs font-medium line-clamp-2">{p.name}</div>
                    <div className="text-xs text-brand-500 font-semibold mt-1">{formatBRL(p.sale_price)}</div>
                  </button>
                ))}
              </div>
            </section>
          </div>
        )}
      </Modal>

      {qrTable && <QrTableModal table={qrTable} onClose={() => setQrTable(null)} />}

      <Modal open={showNewTable} onClose={() => setShowNewTable(false)} title="Cadastrar mesa"
        footer={<><button onClick={() => setShowNewTable(false)} className="btn-secondary">Cancelar</button><button onClick={createTable} className="btn-primary" disabled={!tableNum}>Salvar</button></>}>
        <div className="space-y-3">
          <label className="block"><span className="label">Número/Identificador *</span>
            <input className="input mt-1" value={tableNum} onChange={(e) => setTableNum(e.target.value)} placeholder="01, 02, Balcão 1…" autoFocus /></label>
          <label className="block"><span className="label">Área</span>
            <select className="input mt-1" value={tableArea} onChange={(e) => setTableArea(e.target.value)}>
              <option>Salão</option><option>Varanda</option><option>Externo</option><option>Reservado</option><option>Balcão</option>
            </select></label>
        </div>
      </Modal>
    </div>
  );
}

function QrTableModal({ table, onClose }: { table: any; onClose: () => void }) {
  const [qr, setQr] = useState<string>('');
  const [url, setUrl] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const u = `${window.location.origin}/cardapio/${table.token}`;
    setUrl(u);
    fetch('/api/qrcode?data=' + encodeURIComponent(u)).then(r => r.json()).then(j => setQr(j.qr));
  }, [table.token]);

  function copy() {
    navigator.clipboard.writeText(url);
    setCopied(true); setTimeout(() => setCopied(false), 1500);
  }

  return (
    <Modal open={true} onClose={onClose} title={`QR Code · Mesa ${table.number}`} size="md"
      footer={
        <>
          <button onClick={onClose} className="btn-secondary">Fechar</button>
          <button onClick={() => window.print()} className="btn-primary"><Printer size={14} /> Imprimir</button>
        </>
      }>
      <div className="text-center space-y-3">
        <p className="text-sm text-muted">Cole este QR Code na mesa. O cliente escaneia, vê o cardápio e faz pedidos direto pela cozinha.</p>
        {qr && (
          <div className="flex justify-center">
            <div className="bg-white p-3 rounded-xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qr} alt="QR Code" width={280} height={280} />
            </div>
          </div>
        )}
        <div className="surface-2 border border-app rounded-lg p-2 text-xs flex items-center gap-2">
          <code className="flex-1 truncate text-left">{url}</code>
          <button onClick={copy} className="btn-ghost btn-sm">
            {copied ? '✓ Copiado' : <><Copy size={12} /> Copiar</>}
          </button>
          <a href={url} target="_blank" rel="noreferrer" className="btn-ghost btn-sm"><ExternalLink size={12} /></a>
        </div>
      </div>
    </Modal>
  );
}
