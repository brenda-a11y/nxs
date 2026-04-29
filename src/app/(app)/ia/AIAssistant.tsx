'use client';
import { useEffect, useState } from 'react';
import { Sparkles, RefreshCw, Loader2, TrendingUp, ShieldAlert, Boxes, Calendar, Send } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';

interface Insight { title: string; message: string; severity: string; category: string; }

const SUGGESTIONS = [
  { icon: Boxes, label: 'O que devo comprar nos próximos 7 dias?' },
  { icon: TrendingUp, label: 'Como aumentar o ticket médio?' },
  { icon: Calendar, label: 'Quais produtos terão pico nos próximos dias?' },
  { icon: ShieldAlert, label: 'Há sinais de fraude ou desperdício?' },
];

export default function AIAssistant() {
  const [insights, setInsights] = useState<Insight[]>([]);
  const [provider, setProvider] = useState('');
  const [loading, setLoading] = useState(false);
  const [chat, setChat] = useState<{ role: 'user' | 'ai'; text: string }[]>([]);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);

  async function loadInsights() {
    setLoading(true);
    const r = await fetch('/api/ai/insights', { method: 'POST' });
    const j = await r.json();
    setInsights(j.insights || []); setProvider(j.provider || 'heurístico'); setLoading(false);
  }
  useEffect(() => { loadInsights(); }, []);

  async function ask(question: string) {
    if (!question.trim()) return;
    const q = question.trim();
    setChat((c) => [...c, { role: 'user', text: q }]);
    setInput(''); setThinking(true);
    const r = await fetch('/api/ai/ask', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: q }),
    });
    const j = await r.json();
    setChat((c) => [...c, { role: 'ai', text: j.answer || 'Sem resposta.' }]);
    setThinking(false);
  }

  return (
    <div className="max-w-[1400px] mx-auto">
      <PageHeader title="Assistente IA"
        subtitle="Insights, previsões e respostas inteligentes sobre o seu comércio."
        actions={
          <>
            <span className="badge-info">Provedor: {provider || 'detectando…'}</span>
            <button onClick={loadInsights} className="btn-secondary" disabled={loading}>
              {loading ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />} Atualizar
            </button>
          </>
        } />

      <div className="grid grid-cols-12 gap-6">
        <section className="col-span-12 xl:col-span-7 space-y-4">
          <div className="card card-pad">
            <h3 className="font-semibold mb-3 flex items-center gap-2">
              <Sparkles className="text-brand-500" size={16} /> Insights automáticos
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {insights.map((i, idx) => (
                <div key={idx} className="rounded-lg border border-app surface-2 p-3">
                  <div className="text-[10px] uppercase text-muted mb-1">{i.category}</div>
                  <div className="font-semibold text-sm">{i.title}</div>
                  <div className="text-xs text-muted mt-1">{i.message}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="card flex flex-col h-[480px]">
            <div className="card-pad border-b border-app font-semibold flex items-center gap-2">
              <Sparkles className="text-brand-500" size={16} /> Pergunte ao Assistente
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {chat.length === 0 ? (
                <div className="text-center py-12 text-sm text-muted">
                  Faça uma pergunta sobre suas vendas, estoque ou financeiro.
                </div>
              ) : chat.map((m, i) => (
                <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] rounded-lg px-3 py-2 text-sm ${m.role === 'user' ? 'bg-brand-600 text-white' : 'surface-2 border border-app'}`}>
                    {m.text}
                  </div>
                </div>
              ))}
              {thinking && (
                <div className="flex justify-start">
                  <div className="surface-2 border border-app rounded-lg px-3 py-2 text-sm flex items-center gap-2 text-muted">
                    <Loader2 size={14} className="animate-spin" /> Pensando…
                  </div>
                </div>
              )}
            </div>
            <form onSubmit={(e) => { e.preventDefault(); ask(input); }} className="card-pad border-t border-app flex gap-2">
              <input className="input flex-1" placeholder="Ex.: o que vender mais nos próximos dias?"
                value={input} onChange={(e) => setInput(e.target.value)} />
              <button type="submit" className="btn-primary" disabled={!input.trim() || thinking}>
                <Send size={14} />
              </button>
            </form>
          </div>
        </section>

        <aside className="col-span-12 xl:col-span-5 space-y-4">
          <div className="card card-pad">
            <h3 className="font-semibold mb-3">Perguntas sugeridas</h3>
            <div className="space-y-2">
              {SUGGESTIONS.map((s) => (
                <button key={s.label} onClick={() => ask(s.label)}
                  className="w-full text-left flex items-center gap-3 p-3 rounded-lg border border-app surface-2 hover:border-brand-500/50 transition">
                  <div className="w-8 h-8 rounded-lg bg-brand-500/10 grid place-items-center text-brand-500">
                    <s.icon size={14} />
                  </div>
                  <span className="text-sm">{s.label}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="card card-pad">
            <h3 className="font-semibold mb-2">Configurar provedor</h3>
            <p className="text-sm text-muted mb-3">
              O NexusERP suporta <strong>Gemini</strong> (gratuito) e <strong>Ollama</strong> (local). Defina <code>AI_PROVIDER</code> no arquivo <code>.env</code>.
            </p>
            <ul className="text-xs text-muted space-y-1">
              <li><strong>Gemini:</strong> obtenha uma API key em aistudio.google.com/apikey</li>
              <li><strong>Ollama:</strong> instale localmente e rode <code>ollama pull llama3.2</code></li>
              <li>Sem provedor? O sistema usa insights heurísticos baseados nos seus dados.</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
