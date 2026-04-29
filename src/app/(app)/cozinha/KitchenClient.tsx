'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ChefHat, Wine, Layers, CheckCircle2, Clock, Flame, Volume2, VolumeX } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Item {
  id: number; product_id: number; quantity: number; total: number;
  destination: string | null; status: string; notes: string | null;
  product_name: string; order_id: number; order_at: string;
  table_number: string | null; table_area: string | null;
}

const DEST_TABS = [
  { id: 'todos', label: 'Todos', icon: Layers },
  { id: 'cozinha', label: 'Cozinha', icon: ChefHat },
  { id: 'bar', label: 'Bar', icon: Wine },
];

export default function KitchenClient() {
  const [dest, setDest] = useState('todos');
  const [items, setItems] = useState<Item[]>([]);
  const [sound, setSound] = useState(true);
  const lastIds = useRef<Set<number>>(new Set());

  async function load() {
    const r = await fetch('/api/kitchen?dest=' + dest);
    const j = await r.json();
    const list = j.items || [];
    const newOnes = list.filter((i: Item) => !lastIds.current.has(i.id) && i.status === 'pendente');
    if (newOnes.length && sound && lastIds.current.size > 0) ping();
    lastIds.current = new Set(list.map((i: Item) => i.id));
    setItems(list);
  }
  useEffect(() => { load(); const i = setInterval(load, 5000); return () => clearInterval(i); }, [dest, sound]);

  function ping() {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator(); const gain = ctx.createGain();
      osc.type = 'sine'; osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.setValueAtTime(660, ctx.currentTime + 0.15);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(); osc.stop(ctx.currentTime + 0.4);
    } catch {}
  }

  async function setStatus(id: number, status: string) {
    await fetch('/api/order-items/' + id + '/status', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }),
    });
    load();
  }

  const grouped = useMemo(() => {
    const g: Record<string, Item[]> = { pendente: [], preparando: [], pronto: [] };
    for (const it of items) (g[it.status] ||= []).push(it);
    return g;
  }, [items]);

  return (
    <div className="-m-4 lg:-m-6 min-h-[calc(100vh-4rem)] bg-slate-950 text-white">
      <div className="sticky top-16 z-10 bg-slate-900 border-b border-slate-800 px-4 py-3 flex items-center gap-3">
        <ChefHat className="text-amber-400" />
        <div>
          <h2 className="font-bold leading-none">Painel da Cozinha — KDS</h2>
          <div className="text-xs text-slate-400">{items.length} item(s) em andamento</div>
        </div>
        <div className="ml-auto flex items-center gap-1 bg-slate-800 rounded-lg p-1">
          {DEST_TABS.map((t) => (
            <button key={t.id} onClick={() => setDest(t.id)}
              className={cn('px-3 py-1.5 text-xs rounded-md font-medium flex items-center gap-1.5',
                dest === t.id ? 'bg-amber-500 text-slate-900' : 'text-slate-300 hover:bg-slate-700')}>
              <t.icon size={12} /> {t.label}
            </button>
          ))}
        </div>
        <button onClick={() => setSound(!sound)} className="btn-ghost btn-sm" title="Som de notificação">
          {sound ? <Volume2 size={16} /> : <VolumeX size={16} />}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 p-4">
        <Column title="Pendentes" icon={Clock} color="text-rose-400 border-rose-500"
          items={grouped.pendente || []} action={(it) => setStatus(it.id, 'preparando')}
          actionLabel="Iniciar preparo" actionIcon={Flame} actionColor="bg-amber-500 text-slate-900" />
        <Column title="Em preparo" icon={Flame} color="text-amber-400 border-amber-500"
          items={grouped.preparando || []} action={(it) => setStatus(it.id, 'pronto')}
          actionLabel="Marcar pronto" actionIcon={CheckCircle2} actionColor="bg-emerald-500 text-slate-900" />
        <Column title="Prontos para servir" icon={CheckCircle2} color="text-emerald-400 border-emerald-500"
          items={grouped.pronto || []} action={(it) => setStatus(it.id, 'entregue')}
          actionLabel="Entregue" actionIcon={CheckCircle2} actionColor="bg-slate-700 text-white" />
      </div>
    </div>
  );
}

function Column({ title, icon: Icon, color, items, action, actionLabel, actionIcon: ActIcon, actionColor }: any) {
  return (
    <div className="bg-slate-900 rounded-xl border border-slate-800 overflow-hidden flex flex-col">
      <header className={cn('px-4 py-3 border-b-2 flex items-center gap-2', color)}>
        <Icon size={18} />
        <h3 className="font-bold uppercase text-sm tracking-wider">{title}</h3>
        <span className="ml-auto bg-slate-800 px-2 py-0.5 rounded-full text-xs font-bold">{items.length}</span>
      </header>
      <div className="flex-1 overflow-y-auto p-3 space-y-2 max-h-[calc(100vh-12rem)]">
        {items.length === 0 ? (
          <div className="text-center text-slate-500 text-sm py-6">Nenhum item.</div>
        ) : items.map((it: Item) => {
          const elapsed = Math.floor((Date.now() - new Date(it.order_at).getTime()) / 60000);
          const urgent = elapsed >= 10 && it.status === 'pendente';
          return (
            <div key={it.id} className={cn(
              'rounded-lg p-3 border bg-slate-800',
              urgent ? 'border-rose-500 ring-2 ring-rose-500/40 animate-pulse' : 'border-slate-700',
            )}>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-amber-400 font-bold">Mesa {it.table_number || '—'}</span>
                <span className="text-slate-400">#{it.order_id} · {elapsed} min</span>
              </div>
              <div className="font-bold text-lg leading-tight">{it.quantity}× {it.product_name}</div>
              {it.notes && <div className="text-xs text-amber-300 mt-1 italic">⚠ {it.notes}</div>}
              <div className="text-[10px] uppercase text-slate-500 mt-1">{it.destination || 'cozinha'}</div>
              <button onClick={() => action(it)}
                className={cn('mt-2 w-full px-3 py-2 rounded-lg text-sm font-bold flex items-center justify-center gap-1.5', actionColor)}>
                <ActIcon size={14} /> {actionLabel}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
