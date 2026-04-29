'use client';
import { useEffect, useState } from 'react';
import { Plus, Search, Edit2, Trash2, Users, Gift, Wallet } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import EmptyState from '@/components/ui/EmptyState';
import Modal from '@/components/ui/Modal';
import { formatBRL, formatDate, maskCpfCnpj } from '@/lib/utils';

export default function CustomersClient() {
  const [items, setItems] = useState<any[]>([]);
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<any | null>(null);

  async function load() {
    const r = await fetch('/api/customers?q=' + encodeURIComponent(q));
    setItems((await r.json()).items || []);
  }
  useEffect(() => { const t = setTimeout(load, 200); return () => clearTimeout(t); }, [q]);

  async function save() {
    if (!editing?.name) return;
    const url = editing.id ? `/api/customers/${editing.id}` : '/api/customers';
    const method = editing.id ? 'PUT' : 'POST';
    await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(editing) });
    setEditing(null); load();
  }
  async function remove(id: number) {
    if (!confirm('Excluir cliente?')) return;
    await fetch('/api/customers/' + id, { method: 'DELETE' }); load();
  }

  return (
    <div className="max-w-[1600px] mx-auto">
      <PageHeader title="Clientes" subtitle="Cadastro, fidelidade, cashback e limite de fiado."
        actions={
          <button onClick={() => setEditing({ name: '', credit_limit: 0 })} className="btn-primary">
            <Plus size={14} /> Novo cliente
          </button>
        } />

      <div className="card card-pad mb-4 flex items-center gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input className="input pl-9" placeholder="Buscar por nome, CPF ou telefone…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>

      {items.length ? (
        <div className="table-wrap overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Nome</th><th>Documento</th><th>Contato</th><th>Aniversário</th>
                <th className="text-right">Limite fiado</th><th className="text-right">Saldo</th>
                <th className="text-right">Pontos</th><th className="text-right">Cashback</th><th></th>
              </tr>
            </thead>
            <tbody>
              {items.map((c) => (
                <tr key={c.id}>
                  <td className="font-medium">{c.name}</td>
                  <td className="text-xs font-mono text-muted">{c.document ? maskCpfCnpj(c.document) : '-'}</td>
                  <td className="text-xs">{c.phone}<br /><span className="text-muted">{c.email}</span></td>
                  <td>{formatDate(c.birthday)}</td>
                  <td className="text-right tabular-nums">{formatBRL(c.credit_limit)}</td>
                  <td className={`text-right tabular-nums ${c.credit_balance > 0 ? 'text-rose-500 font-semibold' : ''}`}>
                    {formatBRL(c.credit_balance)}
                  </td>
                  <td className="text-right tabular-nums"><span className="badge-info"><Gift size={10} /> {c.loyalty_points || 0}</span></td>
                  <td className="text-right tabular-nums">{formatBRL(c.cashback)}</td>
                  <td className="text-right whitespace-nowrap">
                    <button onClick={() => setEditing(c)} className="btn-ghost btn-sm"><Edit2 size={13} /></button>
                    <button onClick={() => remove(c.id)} className="btn-ghost btn-sm text-rose-500"><Trash2 size={13} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState icon={Users} title="Nenhum cliente cadastrado" description="Cadastre clientes para fidelizá-los, vender fiado e oferecer cashback." />
      )}

      <Modal open={!!editing} onClose={() => setEditing(null)}
        title={editing?.id ? 'Editar cliente' : 'Novo cliente'}
        footer={
          <>
            <button onClick={() => setEditing(null)} className="btn-secondary">Cancelar</button>
            <button onClick={save} className="btn-primary">Salvar</button>
          </>
        }>
        {editing && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <label className="block md:col-span-2"><span className="label">Nome *</span>
              <input className="input mt-1" value={editing.name || ''} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></label>
            <label className="block"><span className="label">CPF / CNPJ</span>
              <input className="input mt-1" value={editing.document || ''} onChange={(e) => setEditing({ ...editing, document: e.target.value })} /></label>
            <label className="block"><span className="label">Telefone</span>
              <input className="input mt-1" value={editing.phone || ''} onChange={(e) => setEditing({ ...editing, phone: e.target.value })} /></label>
            <label className="block"><span className="label">E-mail</span>
              <input className="input mt-1" value={editing.email || ''} onChange={(e) => setEditing({ ...editing, email: e.target.value })} /></label>
            <label className="block"><span className="label">Aniversário</span>
              <input type="date" className="input mt-1" value={editing.birthday || ''} onChange={(e) => setEditing({ ...editing, birthday: e.target.value })} /></label>
            <label className="block md:col-span-2"><span className="label">Endereço</span>
              <input className="input mt-1" value={editing.address || ''} onChange={(e) => setEditing({ ...editing, address: e.target.value })} /></label>
            <label className="block"><span className="label">Limite fiado (R$)</span>
              <input type="number" step="0.01" className="input mt-1" value={editing.credit_limit ?? 0} onChange={(e) => setEditing({ ...editing, credit_limit: Number(e.target.value) })} /></label>
            <label className="block"><span className="label">Observações</span>
              <input className="input mt-1" value={editing.notes || ''} onChange={(e) => setEditing({ ...editing, notes: e.target.value })} /></label>
          </div>
        )}
      </Modal>
    </div>
  );
}
