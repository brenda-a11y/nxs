import { redirect } from 'next/navigation';
import { getSession, ROLE_HOMES } from '@/lib/auth';
import LoginForm from './LoginForm';

export default function HomePage() {
  const u = getSession();
  if (u) redirect(ROLE_HOMES[u.role] || '/dashboard');
  return (
    <main className="min-h-screen grid lg:grid-cols-2">
      <section className="relative hidden lg:flex flex-col justify-between p-12 overflow-hidden bg-gradient-to-br from-brand-700 via-brand-800 to-brand-950 text-white">
        <div className="absolute inset-0 opacity-30 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.25),transparent_50%),radial-gradient(circle_at_70%_70%,rgba(16,185,129,0.3),transparent_50%)]" />
        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-white/15 backdrop-blur grid place-items-center font-bold text-2xl">N</div>
            <div>
              <div className="text-2xl font-bold leading-none">NexusERP</div>
              <div className="text-sm text-white/70">PDV · Estoque · Fiscal · IA</div>
            </div>
          </div>
        </div>
        <div className="relative z-10 space-y-6">
          <h1 className="text-4xl xl:text-5xl font-bold leading-tight">
            O ERP completo para o seu comércio.
          </h1>
          <p className="text-lg text-white/80 max-w-md">
            Mercados, padarias, bares, lanchonetes, conveniências e lojas em geral. Vendas, estoque, financeiro e fiscal — em um só lugar, com IA integrada.
          </p>
          <ul className="grid grid-cols-2 gap-3 text-sm text-white/80 max-w-lg">
            {['PDV otimizado', 'Estoque inteligente', 'NFC-e / NF-e', 'Mesas e comandas',
              'Financeiro e DRE', 'Compras e XML', 'Multi-caixa', 'Backup automático',
              'Curva ABC', 'Insights de IA'].map((f) => (
              <li key={f} className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> {f}
              </li>
            ))}
          </ul>
        </div>
        <div className="relative z-10 text-xs text-white/60">© NexusERP PDV — Licença comercial.</div>
      </section>

      <section className="flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-md space-y-8">
          <div className="text-center lg:text-left">
            <div className="lg:hidden flex items-center gap-3 justify-center mb-6">
              <div className="w-10 h-10 rounded-xl bg-brand-600 grid place-items-center text-white font-bold">N</div>
              <div className="text-xl font-bold">NexusERP PDV</div>
            </div>
            <h2 className="text-2xl font-semibold">Acesse sua conta</h2>
            <p className="text-sm text-muted mt-1">Entre para gerenciar seu comércio.</p>
          </div>
          <LoginForm />
          <div className="text-xs text-muted text-center">
            Demo: <span className="font-mono">admin / admin</span> ou <span className="font-mono">caixa / caixa</span>
          </div>
        </div>
      </section>
    </main>
  );
}
