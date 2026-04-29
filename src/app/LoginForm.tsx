'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Loader2, LogIn } from 'lucide-react';

export default function LoginForm() {
  const router = useRouter();
  const [user, setUser] = useState('admin');
  const [pass, setPass] = useState('admin');
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: user, password: pass }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        setError(j.error || 'Credenciais inválidas');
        setLoading(false); return;
      }
      const j = await res.json().catch(() => ({}));
      const homes: Record<string, string> = {
        admin: '/dashboard', gerente: '/dashboard',
        caixa: '/pdv', estoque: '/produtos', financeiro: '/financeiro',
        garcom: '/garcom', cozinha: '/cozinha',
      };
      router.replace(homes[j.user?.role] || '/dashboard');
      router.refresh();
    } catch {
      setError('Falha ao conectar.'); setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label className="label">Usuário</label>
        <input className="input mt-1" value={user} onChange={(e) => setUser(e.target.value)} autoFocus required />
      </div>
      <div>
        <label className="label">Senha</label>
        <div className="relative mt-1">
          <input className="input pr-10" type={show ? 'text' : 'password'} value={pass}
            onChange={(e) => setPass(e.target.value)} required />
          <button type="button" onClick={() => setShow((s) => !s)}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-muted hover:text-current">
            {show ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
      </div>
      {error && <div className="text-sm text-red-500 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">{error}</div>}
      <button type="submit" disabled={loading} className="btn-primary w-full btn-lg">
        {loading ? <Loader2 size={18} className="animate-spin" /> : <LogIn size={18} />}
        Entrar
      </button>
    </form>
  );
}
