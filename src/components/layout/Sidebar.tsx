'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard, ShoppingCart, Package, Boxes, Users, Truck, ShoppingBag,
  Wallet, FileText, BarChart3, Sparkles, UtensilsCrossed, Banknote, Settings,
  ChevronDown, Building2, ChefHat, ConciergeBell,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useState } from 'react';
import type { Role } from '@/lib/auth';

interface Item { href: string; label: string; icon: any; roles: Role[]; }
interface Group { label: string; items: Item[]; }

const ALL: Role[] = ['admin', 'gerente', 'caixa', 'estoque', 'financeiro', 'garcom', 'cozinha'];

const GROUPS: Group[] = [
  {
    label: 'Operação',
    items: [
      { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'gerente', 'caixa', 'estoque', 'financeiro'] },
      { href: '/pdv', label: 'PDV — Vendas', icon: ShoppingCart, roles: ['admin', 'gerente', 'caixa'] },
      { href: '/garcom', label: 'Garçom (mobile)', icon: ConciergeBell, roles: ['admin', 'gerente', 'garcom', 'caixa'] },
      { href: '/cozinha', label: 'Cozinha / KDS', icon: ChefHat, roles: ['admin', 'gerente', 'cozinha'] },
      { href: '/restaurante', label: 'Mesas / Salão', icon: UtensilsCrossed, roles: ['admin', 'gerente', 'caixa', 'garcom'] },
      { href: '/caixas', label: 'Caixas', icon: Banknote, roles: ['admin', 'gerente', 'caixa'] },
    ],
  },
  {
    label: 'Cadastros',
    items: [
      { href: '/produtos', label: 'Produtos', icon: Package, roles: ['admin', 'gerente', 'estoque'] },
      { href: '/estoque', label: 'Estoque', icon: Boxes, roles: ['admin', 'gerente', 'estoque'] },
      { href: '/clientes', label: 'Clientes', icon: Users, roles: ['admin', 'gerente', 'caixa', 'financeiro', 'garcom'] },
      { href: '/fornecedores', label: 'Fornecedores', icon: Truck, roles: ['admin', 'gerente', 'estoque', 'financeiro'] },
    ],
  },
  {
    label: 'Gestão',
    items: [
      { href: '/compras', label: 'Compras', icon: ShoppingBag, roles: ['admin', 'gerente', 'estoque'] },
      { href: '/financeiro', label: 'Financeiro', icon: Wallet, roles: ['admin', 'gerente', 'financeiro'] },
      { href: '/fiscal', label: 'Fiscal / Notas', icon: FileText, roles: ['admin', 'gerente', 'financeiro'] },
      { href: '/relatorios', label: 'Relatórios', icon: BarChart3, roles: ['admin', 'gerente', 'financeiro'] },
      { href: '/ia', label: 'Assistente IA', icon: Sparkles, roles: ['admin', 'gerente'] },
    ],
  },
  {
    label: 'Sistema',
    items: [
      { href: '/usuarios', label: 'Usuários', icon: Users, roles: ['admin'] },
      { href: '/empresa', label: 'Empresa', icon: Building2, roles: ['admin'] },
      { href: '/configuracoes', label: 'Configurações', icon: Settings, roles: ['admin', 'gerente'] },
    ],
  },
];

export default function Sidebar({ role }: { role: Role }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside className={cn(
      'sticky top-0 h-screen border-r border-app surface flex flex-col transition-all',
      collapsed ? 'w-16' : 'w-64',
    )}>
      <div className="h-16 flex items-center gap-3 px-4 border-b border-app">
        <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 grid place-items-center text-white font-bold shadow-glow">N</div>
        {!collapsed && (
          <div className="min-w-0">
            <div className="font-semibold leading-none truncate">NexusERP</div>
            <div className="text-[11px] text-muted">PDV Profissional</div>
          </div>
        )}
        <button
          onClick={() => setCollapsed((c) => !c)}
          className="ml-auto p-1.5 rounded hover:bg-black/5 dark:hover:bg-white/5"
          title="Colapsar">
          <ChevronDown size={16} className={cn('transition-transform', collapsed ? '-rotate-90' : 'rotate-90')} />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto p-2 space-y-4">
        {GROUPS.map((g) => {
          const visible = g.items.filter((i) => i.roles.includes(role));
          if (!visible.length) return null;
          return (
            <div key={g.label}>
              {!collapsed && <div className="label px-3 mb-1.5">{g.label}</div>}
              <ul className="space-y-0.5">
                {visible.map((i) => {
                  const active = pathname === i.href || pathname.startsWith(i.href + '/');
                  const Icon = i.icon;
                  return (
                    <li key={i.href}>
                      <Link
                        href={i.href}
                        className={cn(
                          'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                          active
                            ? 'bg-brand-600 text-white shadow-sm'
                            : 'hover:bg-black/5 dark:hover:bg-white/5',
                          collapsed && 'justify-center',
                        )}
                        title={collapsed ? i.label : undefined}
                      >
                        <Icon size={18} className="shrink-0" />
                        {!collapsed && <span className="truncate">{i.label}</span>}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      {!collapsed && (
        <div className="p-3 border-t border-app text-[11px] text-muted">
          v1.1.0 · NexusERP PDV
        </div>
      )}
    </aside>
  );
}
