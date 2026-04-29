'use client';
import { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, Truck, Search } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import EmptyState from '@/components/ui/EmptyState';
import Modal from '@/components/ui/Modal';
import { maskCpfCnpj } from '@/lib/utils';

export default function SuppliersClient() {
  const [items, setItems] = useState<any[]>([]);
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<any | null>(null);

  async function load() {
    const r = await fetch('/api/suppliers?q=' + encodeURIComponent(q));
    setItems((await r.json()).items || []);
  }
  useEffect(() => { const t = setTimeout(load, 200); return () => clearTimeout(t); }, [q]);

  async function save() {
    if (!editing?.name) return;
    const url = editing.id ? `/api/suppliers/${editing.id}` : '/api/suppliers';
    await fetch(url, { method: editing.id ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(editing) });
    setEditing(null); load();
  }
  async function remove(id: number) {
    if (!confirm('Excluir fornecedor?')) return;
    await fetch('/api/suppliers/' + id, { method: 'DELETE' }); load();
  }

  return (
    <div className="max-w-[1400px] mx-auto">
      <PageHeader title="Fornecedores" subtitle="Cadastro e histórico de compras."
        actions={<button onClick={() => setEditing({ name: '' })} className="btn-primary"><Plus size={14} /> Novo fornecedor</button>} />

      <div className="card card-pad mb-4 flex items-center gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input className="input pl-9" placeholder="Buscar fornecedor…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>

      {items.length ? (
        <div className="table-wrap overflow-x-auto">
          <table className="table">
            <thead><tr><th>Nome</th><th>CNPJ</th><th>Contato</th><th>Endereço</th><th></th></tr></thead>
            <tbody>
              {items.map((s) => (
                <tr key={s.id}>
                  <td className="font-medium">{s.name}</td>
                  <td className="text-xs font-mono text-muted">{s.document ? maskCpfCnpj(s.document) : '-'}</td>
                  <td className="text-xs">{s.phone}<br /><span className="text-muted">{s.email}</span></td>
                  <td className="text-xs text-muted">{s.address}</td>
                  <td className="text-right whitespace-nowrap">
                    <button onClick={() => setEditing(s)} className="btn-ghost btn-sm"><Edit2 size={13} /></button>
                    <button onClick={() => remove(s.id)} className="btn-ghost btn-sm text-rose-500"><Trash2 size={13} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState icon={Truck} title="Sem fornecedores" description="Cadastre fornecedores para suas compras." />
      )}

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? 'Editar fornecedor' : 'Novo fornecedor'}
        footer={<><button onClick={() => setEditing(null)} className="btn-secondary">Cancelar</button><button onClick={save} className="btn-primary">Salvar</button></>}>
        {editing && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <label className="block md:col-span-2"><span className="label">Razão Social *</span>
              <input className="input mt-1" value={editing.name || ''} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></label>
            <label className="block"><span className="label">CNPJ</span>
              <input className="input mt-1" value={editing.document || ''} onChange={(e) => setEditing({ ...editing, document: e.target.value })} /></label>
            <label className="block"><span className="label">IE</span>
              <input className="input mt-1" value={editing.ie || ''} onChange={(e) => setEditing({ ...editing, ie: e.target.value })} /></label>
            <label className="block"><span className="label">E-mail</span>
              <input className="input mt-1" value={editing.email || ''} onChange={(e) => setEditing({ ...editing, email: e.target.value })} /></label>
            <label className="block"><span className="label">Telefone</span>
              <input className="input mt-1" value={editing.phone || ''} onChange={(e) => setEditing({ ...editing, phone: e.target.value })} /></label>
            <label className="block md:col-span-2"><span className="label">Endereço</span>
              <input className="input mt-1" value={editing.address || ''} onChange={(e) => setEditing({ ...editing, address: e.target.value })} /></label>
            <label className="block md:col-span-2"><span className="label">Notas</span>
              <textarea className="input mt-1" rows={2} value={editing.notes || ''} onChange={(e) => setEditing({ ...editing, notes: e.target.value })} /></label>
          </div>
        )}
      </Modal>
    </div>
  );
}
