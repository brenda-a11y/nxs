'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bell, Sun, Moon, LogOut, User } from 'lucide-react';
import type { SessionUser } from '@/lib/auth';

const ROLE_LABEL: Record<string, string> = {
  admin: 'Administrador', gerente: 'Gerente', caixa: 'Caixa',
  estoque: 'Estoque', financeiro: 'Financeiro',
  garcom: 'Garçom', cozinha: 'Cozinha / Bar',
};

export default function Topbar({ user }: { user: SessionUser }) {
  const router = useRouter();
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [now, setNow] = useState<string>('');

  useEffect(() => {
    const t = (localStorage.getItem('nexus-theme') as 'dark' | 'light') || 'dark';
    setTheme(t);
    document.documentElement.classList.toggle('dark', t === 'dark');
    const tick = () => setNow(new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }));
    tick();
    const i = setInterval(tick, 30_000);
    return () => clearInterval(i);
  }, []);

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    localStorage.setItem('nexus-theme', next);
    document.documentElement.classList.toggle('dark', next === 'dark');
  }

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.replace('/');
    router.refresh();
  }

  return (
    <header className="h-16 sticky top-0 z-20 surface border-b border-app flex items-center px-4 lg:px-6 gap-3">
      <div className="flex-1 min-w-0">
        <div className="text-xs text-muted">{now}</div>
        <div className="text-sm font-semibold truncate">Bem-vindo(a), {user.name}</div>
      </div>
      <button onClick={toggleTheme} className="btn-ghost" title="Tema">
        {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
      </button>
      <button className="btn-ghost relative" title="Notificações">
        <Bell size={18} />
        <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-emerald-500 rounded-full" />
      </button>
      <div className="hidden md:flex items-center gap-2 px-3 py-1.5 surface-2 rounded-lg border border-app">
        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-brand-400 to-brand-700 grid place-items-center text-white">
          <User size={14} />
        </div>
        <div className="leading-tight">
          <div className="text-xs font-semibold">{user.username}</div>
          <div className="text-[10px] text-muted">{ROLE_LABEL[user.role] || user.role}</div>
        </div>
      </div>
      <button onClick={logout} className="btn-secondary btn-sm" title="Sair">
        <LogOut size={14} /> Sair
      </button>
    </header>
  );
}
