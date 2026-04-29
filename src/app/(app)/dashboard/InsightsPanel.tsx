'use client';
import { useEffect, useState } from 'react';
import { Sparkles, Loader2, RefreshCw } from 'lucide-react';

interface Insight {
  title: string; message: string;
  severity: 'info' | 'success' | 'warning' | 'danger';
  category: string;
}

const SEV_STYLE: Record<string, string> = {
  info: 'border-brand-500/30 bg-brand-500/5',
  success: 'border-emerald-500/30 bg-emerald-500/5',
  warning: 'border-amber-500/30 bg-amber-500/5',
  danger: 'border-rose-500/30 bg-rose-500/5',
};
const SEV_DOT: Record<string, string> = {
  info: 'bg-brand-500', success: 'bg-emerald-500',
  warning: 'bg-amber-500', danger: 'bg-rose-500',
};

export default function InsightsPanel() {
  const [insights, setInsights] = useState<Insight[]>([]);
  const [loading, setLoading] = useState(false);
  const [provider, setProvider] = useState<string>('');

  async function load() {
    setLoading(true);
    try {
      const r = await fetch('/api/ai/insights', { method: 'POST' });
      const j = await r.json();
      setInsights(j.insights || []);
      setProvider(j.provider || 'heurístico');
    } finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  return (
    <div className="card card-pad">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Sparkles className="text-brand-500" size={18} />
          <h3 className="font-semibold">Assistente IA · Insights</h3>
          <span className="badge-info text-[10px]">{provider}</span>
        </div>
        <button onClick={load} className="btn-ghost btn-sm" disabled={loading}>
          {loading ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
          Atualizar
        </button>
      </div>
      {loading && !insights.length ? (
        <div className="text-sm text-muted py-8 text-center">Analisando seus dados…</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {insights.map((i, idx) => (
            <div key={idx} className={`rounded-lg border p-4 ${SEV_STYLE[i.severity] || SEV_STYLE.info}`}>
              <div className="flex items-center gap-2 mb-1">
                <span className={`w-2 h-2 rounded-full ${SEV_DOT[i.severity] || SEV_DOT.info}`} />
                <span className="text-xs uppercase tracking-wider font-semibold text-muted">{i.category}</span>
              </div>
              <div className="font-semibold mb-1">{i.title}</div>
              <div className="text-sm text-muted">{i.message}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
