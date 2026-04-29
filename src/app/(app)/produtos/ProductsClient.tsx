'use client';
import { useEffect, useState } from 'react';
import { Plus, Search, Edit2, Trash2, Package, Filter, Download } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import EmptyState from '@/components/ui/EmptyState';
import Modal from '@/components/ui/Modal';
import { formatBRL, formatNumber } from '@/lib/utils';

interface Product {
  id: number; name: string; sku: string; barcode: string;
  category_id: number | null; category_name: string | null;
  supplier_id: number | null; supplier_name: string | null;
  unit: string; cost_price: number; sale_price: number;
  stock: number; min_stock: number; ncm: string | null;
  active: number;
}

export default function ProductsClient({ categories, suppliers }: { categories: any[]; suppliers: any[] }) {
  const [items, setItems] = useState<Product[]>([]);
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<Partial<Product> | null>(null);

  async function load() {
    const r = await fetch('/api/products?q=' + encodeURIComponent(q));
    const d = await r.json();
    setItems(d.items || []);
  }
  useEffect(() => { const t = setTimeout(load, 200); return () => clearTimeout(t); }, [q]);

  async function save() {
    if (!editing?.name) return;
    const url = editing.id ? `/api/products/${editing.id}` : '/api/products';
    const method = editing.id ? 'PUT' : 'POST';
    await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(editing) });
    setEditing(null); load();
  }

  async function remove(id: number) {
    if (!confirm('Inativar este produto?')) return;
    await fetch('/api/products/' + id, { method: 'DELETE' });
    load();
  }

  function newProduct() {
    setEditing({ name: '', sku: '', barcode: '', unit: 'UN', cost_price: 0, sale_price: 0, stock: 0, min_stock: 0, active: 1 });
  }

  return (
    <div className="max-w-[1600px] mx-auto">
      <PageHeader
        title="Produtos"
        subtitle="Cadastro completo com NCM, CFOP, estoque, custo e venda."
        actions={
          <>
            <button className="btn-secondary"><Download size={14} /> Exportar</button>
            <button onClick={newProduct} className="btn-primary"><Plus size={14} /> Novo produto</button>
          </>
        }
      />

      <div className="card card-pad mb-4 flex items-center gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input className="input pl-9" placeholder="Buscar por nome, código de barras ou SKU…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <button className="btn-secondary"><Filter size={14} /> Filtros</button>
      </div>

      {items.length ? (
        <div className="table-wrap overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Produto</th><th>SKU / Barcode</th><th>Categoria</th>
                <th className="text-right">Custo</th><th className="text-right">Venda</th>
                <th className="text-right">Margem</th><th className="text-right">Estoque</th>
                <th>Status</th><th></th>
              </tr>
            </thead>
            <tbody>
              {items.map((p) => {
                const margin = p.cost_price > 0 ? ((p.sale_price - p.cost_price) / p.cost_price) * 100 : 0;
                const low = p.stock <= p.min_stock && p.min_stock > 0;
                return (
                  <tr key={p.id}>
                    <td>
                      <div className="font-medium">{p.name}</div>
                      <div className="text-xs text-muted">{p.unit}{p.ncm ? ` · NCM ${p.ncm}` : ''}</div>
                    </td>
                    <td className="text-xs font-mono text-muted">
                      <div>{p.sku || '-'}</div><div>{p.barcode || ''}</div>
                    </td>
                    <td><span className="badge-gray">{p.category_name || 'Sem categoria'}</span></td>
                    <td className="text-right tabular-nums">{formatBRL(p.cost_price)}</td>
                    <td className="text-right tabular-nums font-semibold">{formatBRL(p.sale_price)}</td>
                    <td className={`text-right tabular-nums ${margin >= 30 ? 'text-emerald-500' : margin >= 10 ? 'text-amber-500' : 'text-rose-500'}`}>
                      {formatNumber(margin, 1)}%
                    </td>
                    <td className={`text-right tabular-nums ${low ? 'text-rose-500 font-semibold' : ''}`}>
                      {formatNumber(p.stock, 0)} {p.unit}
                    </td>
                    <td>{p.active ? <span className="badge-success">Ativo</span> : <span className="badge-gray">Inativo</span>}</td>
                    <td className="text-right whitespace-nowrap">
                      <button onClick={() => setEditing(p)} className="btn-ghost btn-sm"><Edit2 size={13} /></button>
                      <button onClick={() => remove(p.id)} className="btn-ghost btn-sm text-rose-500"><Trash2 size={13} /></button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState icon={Package} title="Nenhum produto"
          description="Cadastre seus produtos para começar a vender."
          action={<button onClick={newProduct} className="btn-primary"><Plus size={14} /> Novo produto</button>} />
      )}

      <Modal open={!!editing} onClose={() => setEditing(null)}
        title={editing?.id ? 'Editar produto' : 'Novo produto'}
        size="xl"
        footer={
          <>
            <button onClick={() => setEditing(null)} className="btn-secondary">Cancelar</button>
            <button onClick={save} className="btn-primary">Salvar</button>
          </>
        }
      >
        {editing && <ProductForm value={editing} onChange={setEditing} categories={categories} suppliers={suppliers} />}
      </Modal>
    </div>
  );
}

function ProductForm({ value, onChange, categories, suppliers }: any) {
  const set = (patch: any) => onChange({ ...value, ...patch });
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div className="md:col-span-2 space-y-3">
        <label className="block"><span className="label">Nome *</span>
          <input className="input mt-1" value={value.name || ''} onChange={(e) => set({ name: e.target.value })} required /></label>
        <label className="block"><span className="label">Descrição</span>
          <textarea className="input mt-1" rows={2} value={value.description || ''} onChange={(e) => set({ description: e.target.value })} /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block"><span className="label">SKU</span>
            <input className="input mt-1" value={value.sku || ''} onChange={(e) => set({ sku: e.target.value })} /></label>
          <label className="block"><span className="label">Cód. de barras</span>
            <input className="input mt-1" value={value.barcode || ''} onChange={(e) => set({ barcode: e.target.value })} /></label>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="block"><span className="label">Categoria</span>
            <select className="input mt-1" value={value.category_id || ''} onChange={(e) => set({ category_id: Number(e.target.value) || null })}>
              <option value="">— sem —</option>
              {categories.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select></label>
          <label className="block"><span className="label">Fornecedor</span>
            <select className="input mt-1" value={value.supplier_id || ''} onChange={(e) => set({ supplier_id: Number(e.target.value) || null })}>
              <option value="">— —</option>
              {suppliers.map((s: any) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select></label>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <label className="block"><span className="label">Unidade</span>
            <select className="input mt-1" value={value.unit || 'UN'} onChange={(e) => set({ unit: e.target.value })}>
              {['UN', 'KG', 'L', 'CX', 'PCT', 'M', 'M²'].map((u) => <option key={u}>{u}</option>)}
            </select></label>
          <label className="block"><span className="label">Localização</span>
            <input className="input mt-1" value={value.location || ''} onChange={(e) => set({ location: e.target.value })} /></label>
          <label className="block"><span className="label">Status</span>
            <select className="input mt-1" value={value.active ? '1' : '0'} onChange={(e) => set({ active: e.target.value === '1' ? 1 : 0 })}>
              <option value="1">Ativo</option><option value="0">Inativo</option>
            </select></label>
        </div>
      </div>
      <div className="space-y-3">
        <div className="surface-2 border border-app rounded-lg p-3 space-y-2">
          <div className="label">Preços</div>
          <label className="block"><span className="text-xs text-muted">Custo (R$)</span>
            <input type="number" step="0.01" className="input mt-1" value={value.cost_price ?? 0} onChange={(e) => set({ cost_price: Number(e.target.value) })} /></label>
          <label className="block"><span className="text-xs text-muted">Venda (R$)</span>
            <input type="number" step="0.01" className="input mt-1" value={value.sale_price ?? 0} onChange={(e) => set({ sale_price: Number(e.target.value) })} /></label>
          {value.cost_price > 0 && (
            <div className="text-xs text-muted">
              Margem: <span className="font-semibold text-emerald-500">
                {(((value.sale_price - value.cost_price) / value.cost_price) * 100).toFixed(1)}%
              </span>
            </div>
          )}
        </div>
        <div className="surface-2 border border-app rounded-lg p-3 space-y-2">
          <div className="label">Estoque</div>
          <label className="block"><span className="text-xs text-muted">Atual</span>
            <input type="number" step="0.01" className="input mt-1" value={value.stock ?? 0} onChange={(e) => set({ stock: Number(e.target.value) })} /></label>
          <label className="block"><span className="text-xs text-muted">Mínimo</span>
            <input type="number" step="0.01" className="input mt-1" value={value.min_stock ?? 0} onChange={(e) => set({ min_stock: Number(e.target.value) })} /></label>
        </div>
        <div className="surface-2 border border-app rounded-lg p-3 space-y-2">
          <div className="label">Fiscal</div>
          <label className="block"><span className="text-xs text-muted">NCM</span>
            <input className="input mt-1" value={value.ncm || ''} onChange={(e) => set({ ncm: e.target.value })} /></label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block"><span className="text-xs text-muted">CFOP</span>
              <input className="input mt-1" value={value.cfop || ''} onChange={(e) => set({ cfop: e.target.value })} /></label>
            <label className="block"><span className="text-xs text-muted">CST</span>
              <input className="input mt-1" value={value.cst || ''} onChange={(e) => set({ cst: e.target.value })} /></label>
          </div>
        </div>
      </div>
    </div>
  );
}
