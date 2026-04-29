'use client';
import { useEffect, useState } from 'react';
import { Printer, Barcode, Scale, ShieldAlert, Database, Sparkles, Save, Download, Upload } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';

export default function SettingsClient() {
  const [hw, setHw] = useState<any>({
    printer_name: '', printer_width: 48, printer_open_drawer: true,
    barcode_prefix: '', scale_brand: 'toledo', scale_port: 'COM3', scale_baud: 9600,
    customer_display: false,
  });
  const [saved, setSaved] = useState(false);

  async function load() {
    const r = await fetch('/api/settings/hardware');
    const j = await r.json();
    if (j.value) setHw({ ...hw, ...j.value });
  }
  useEffect(() => { load(); }, []);

  async function save() {
    await fetch('/api/settings/hardware', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(hw),
    });
    setSaved(true); setTimeout(() => setSaved(false), 2500);
  }

  async function backup() {
    const r = await fetch('/api/backup/create', { method: 'POST' });
    const j = await r.json();
    alert(j.ok ? `Backup criado: ${j.path}` : `Erro: ${j.error}`);
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <PageHeader title="Configurações"
        subtitle="Hardware, impressão, fiscal, IA e backup."
        actions={<>
          {saved && <span className="text-emerald-500 text-sm self-center">✓ Salvo!</span>}
          <button onClick={save} className="btn-primary"><Save size={14} /> Salvar</button>
        </>} />

      <Section icon={Printer} title="Impressora térmica"
        desc="Configuração da impressora cupom (não fiscal e fiscal).">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="block"><span className="label">Nome da impressora</span>
            <input className="input mt-1" value={hw.printer_name} onChange={(e) => setHw({ ...hw, printer_name: e.target.value })}
              placeholder="Ex.: EPSON TM-T20" /></label>
          <label className="block"><span className="label">Largura (caracteres)</span>
            <select className="input mt-1" value={hw.printer_width} onChange={(e) => setHw({ ...hw, printer_width: Number(e.target.value) })}>
              <option value={32}>32 (58mm)</option>
              <option value={48}>48 (80mm)</option>
            </select></label>
          <label className="flex items-center gap-2 md:col-span-2">
            <input type="checkbox" checked={hw.printer_open_drawer} onChange={(e) => setHw({ ...hw, printer_open_drawer: e.target.checked })} />
            <span className="text-sm">Abrir gaveta automaticamente após cada venda</span>
          </label>
        </div>
      </Section>

      <Section icon={Barcode} title="Leitor de código de barras"
        desc="O leitor funciona como teclado — basta deixar o foco no campo de busca do PDV.">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="block"><span className="label">Prefixo (opcional)</span>
            <input className="input mt-1" value={hw.barcode_prefix} onChange={(e) => setHw({ ...hw, barcode_prefix: e.target.value })} /></label>
        </div>
      </Section>

      <Section icon={Scale} title="Balança"
        desc="Compatível com Toledo, Filizola e similares (saída serial).">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <label className="block"><span className="label">Marca</span>
            <select className="input mt-1" value={hw.scale_brand} onChange={(e) => setHw({ ...hw, scale_brand: e.target.value })}>
              <option value="toledo">Toledo</option>
              <option value="filizola">Filizola</option>
              <option value="urano">Urano</option>
              <option value="mp">MP / Magna</option>
            </select></label>
          <label className="block"><span className="label">Porta</span>
            <input className="input mt-1" value={hw.scale_port} onChange={(e) => setHw({ ...hw, scale_port: e.target.value })} /></label>
          <label className="block"><span className="label">Baud rate</span>
            <select className="input mt-1" value={hw.scale_baud} onChange={(e) => setHw({ ...hw, scale_baud: Number(e.target.value) })}>
              {[2400, 4800, 9600, 19200].map(n => <option key={n} value={n}>{n}</option>)}
            </select></label>
        </div>
      </Section>

      <Section icon={Sparkles} title="Inteligência Artificial"
        desc="Configure o provedor de IA preferido. Edite o arquivo .env e reinicie.">
        <div className="text-xs text-muted space-y-2">
          <div><code className="bg-black/5 dark:bg-white/5 px-1 rounded">AI_PROVIDER=gemini</code> e <code>GEMINI_API_KEY=...</code> — gratuito até quota mensal</div>
          <div><code>AI_PROVIDER=ollama</code> — IA local, sem custo (instale Ollama e rode <code>ollama pull llama3.2</code>)</div>
          <div>Sem provedor — o sistema usa insights heurísticos baseados nos seus dados.</div>
        </div>
      </Section>

      <Section icon={Database} title="Backup">
        <div className="flex flex-wrap gap-2">
          <button onClick={backup} className="btn-secondary"><Download size={14} /> Criar backup agora</button>
          <button className="btn-secondary"><Upload size={14} /> Restaurar de arquivo</button>
        </div>
        <p className="text-xs text-muted mt-3">
          Os backups são salvos em <code>./data/backups/</code>. Configure backup automático em
          <code>NEXUS_AUTO_BACKUP=cron</code> futuramente.
        </p>
      </Section>

      <Section icon={ShieldAlert} title="Auditoria">
        <p className="text-sm text-muted">Toda ação relevante (login, vendas, cancelamentos, alterações) é registrada em <code>audit_logs</code>.</p>
      </Section>
    </div>
  );
}

function Section({ icon: Icon, title, desc, children }: any) {
  return (
    <div className="card card-pad">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-lg bg-brand-500/10 grid place-items-center text-brand-500"><Icon size={18} /></div>
        <div>
          <div className="font-semibold">{title}</div>
          {desc && <div className="text-xs text-muted">{desc}</div>}
        </div>
      </div>
      {children}
    </div>
  );
}
