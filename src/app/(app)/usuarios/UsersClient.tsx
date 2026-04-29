'use client';
import { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, ShieldCheck } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import Modal from '@/components/ui/Modal';
import { formatDate } from '@/lib/utils';

const ROLES = ['admin', 'gerente', 'caixa', 'estoque', 'financeiro', 'garcom', 'cozinha'];
const ROLE_LABEL: Record<string, string> = {
  admin: 'Administrador', gerente: 'Gerente', caixa: 'Operador de Caixa',
  estoque: 'Estoquista', financeiro: 'Financeiro',
  garcom: 'Garçom', cozinha: 'Cozinha / Bar',
};

export default function UsersClient() {
  const [items, setItems] = useState<any[]>([]);
  const [editing, setEditing] = useState<any | null>(null);

  async function load() { setItems((await (await fetch('/api/users')).json()).items || []); }
  useEffect(() => { load(); }, []);

  async function save() {
    if (!editing?.username || (!editing.id && !editing.password)) return;
    const url = editing.id ? `/api/users/${editing.id}` : '/api/users';
    await fetch(url, { method: editing.id ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(editing) });
    setEditing(null); load();
  }
  async function remove(id: number) {
    if (!confirm('Inativar usuário?')) return;
    await fetch('/api/users/' + id, { method: 'DELETE' }); load();
  }

  return (
    <div className="max-w-[1300px] mx-auto">
      <PageHeader title="Usuários e permissões" subtitle="Controle de acesso por papel."
        actions={<button onClick={() => setEditing({ name: '', username: '', role: 'caixa', password: '', active: 1 })} className="btn-primary"><Plus size={14} /> Novo usuário</button>} />

      <div className="table-wrap overflow-x-auto">
        <table className="table">
          <thead><tr><th>Nome</th><th>Usuário</th><th>Papel</th><th>Criado</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {items.map((u) => (
              <tr key={u.id}>
                <td className="font-medium">{u.name}</td>
                <td className="font-mono text-xs">{u.username}</td>
                <td><span className="badge-info"><ShieldCheck size={10} /> {ROLE_LABEL[u.role] || u.role}</span></td>
                <td>{formatDate(u.created_at)}</td>
                <td>{u.active ? <span className="badge-success">Ativo</span> : <span className="badge-gray">Inativo</span>}</td>
                <td className="text-right whitespace-nowrap">
                  <button onClick={() => setEditing({ ...u, password: '' })} className="btn-ghost btn-sm"><Edit2 size={13} /></button>
                  <button onClick={() => remove(u.id)} className="btn-ghost btn-sm text-rose-500"><Trash2 size={13} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={!!editing} onClose={() => setEditing(null)}
        title={editing?.id ? 'Editar usuário' : 'Novo usuário'}
        footer={<><button onClick={() => setEditing(null)} className="btn-secondary">Cancelar</button><button onClick={save} className="btn-primary">Salvar</button></>}>
        {editing && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <label className="block md:col-span-2"><span className="label">Nome *</span>
              <input className="input mt-1" value={editing.name || ''} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></label>
            <label className="block"><span className="label">Usuário *</span>
              <input className="input mt-1" value={editing.username || ''} onChange={(e) => setEditing({ ...editing, username: e.target.value })} disabled={!!editing.id} /></label>
            <label className="block"><span className="label">{editing.id ? 'Nova senha (em branco mantém)' : 'Senha *'}</span>
              <input type="password" className="input mt-1" value={editing.password || ''} onChange={(e) => setEditing({ ...editing, password: e.target.value })} /></label>
            <label className="block"><span className="label">Papel</span>
              <select className="input mt-1" value={editing.role} onChange={(e) => setEditing({ ...editing, role: e.target.value })}>
                {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
              </select></label>
            <label className="block"><span className="label">Status</span>
              <select className="input mt-1" value={editing.active ? '1' : '0'} onChange={(e) => setEditing({ ...editing, active: e.target.value === '1' ? 1 : 0 })}>
                <option value="1">Ativo</option><option value="0">Inativo</option>
              </select></label>
          </div>
        )}
      </Modal>
    </div>
  );
}
