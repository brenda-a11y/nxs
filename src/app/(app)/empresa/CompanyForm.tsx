'use client';
import { useState } from 'react';
import { Save, Building2, ShieldCheck } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';

export default function CompanyForm({ initial }: { initial: any }) {
  const [v, setV] = useState(initial);
  const [saved, setSaved] = useState(false);
  const set = (p: any) => setV({ ...v, ...p });

  async function save() {
    await fetch('/api/settings/company', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(v),
    });
    setSaved(true); setTimeout(() => setSaved(false), 2500);
  }

  return (
    <div className="max-w-3xl mx-auto">
      <PageHeader title="Empresa" subtitle="Dados cadastrais usados em cupons, notas fiscais e relatórios." />
      <div className="card card-pad space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-app">
          <div className="w-12 h-12 rounded-xl bg-brand-500/10 grid place-items-center text-brand-500"><Building2 /></div>
          <div>
            <div className="font-semibold">Identificação</div>
            <div className="text-xs text-muted">Esses dados serão impressos nos cupons.</div>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="block md:col-span-2"><span className="label">Razão Social / Fantasia *</span>
            <input className="input mt-1" value={v.name || ''} onChange={(e) => set({ name: e.target.value })} /></label>
          <label className="block"><span className="label">CNPJ</span>
            <input className="input mt-1" value={v.cnpj || ''} onChange={(e) => set({ cnpj: e.target.value })} /></label>
          <label className="block"><span className="label">Inscrição Estadual</span>
            <input className="input mt-1" value={v.ie || ''} onChange={(e) => set({ ie: e.target.value })} /></label>
          <label className="block md:col-span-2"><span className="label">Endereço</span>
            <input className="input mt-1" value={v.address || ''} onChange={(e) => set({ address: e.target.value })} /></label>
          <label className="block"><span className="label">Telefone</span>
            <input className="input mt-1" value={v.phone || ''} onChange={(e) => set({ phone: e.target.value })} /></label>
          <label className="block"><span className="label">E-mail</span>
            <input className="input mt-1" value={v.email || ''} onChange={(e) => set({ email: e.target.value })} /></label>
          <label className="block"><span className="label">Regime Tributário</span>
            <select className="input mt-1" value={v.tax_regime || 'simples'} onChange={(e) => set({ tax_regime: e.target.value })}>
              <option value="simples">Simples Nacional</option>
              <option value="presumido">Lucro Presumido</option>
              <option value="real">Lucro Real</option>
              <option value="mei">MEI</option>
            </select></label>
          <label className="block"><span className="label">Tipo de comércio</span>
            <select className="input mt-1" value={v.business_type || 'mercado'} onChange={(e) => set({ business_type: e.target.value })}>
              <option value="mercado">Mercado / Mercearia</option>
              <option value="padaria">Padaria</option>
              <option value="bar">Bar / Lanchonete</option>
              <option value="restaurante">Restaurante</option>
              <option value="conveniencia">Conveniência</option>
              <option value="adega">Adega</option>
              <option value="loja">Loja em geral</option>
            </select></label>
          <label className="block"><span className="label">Cidade (PIX)</span>
            <input className="input mt-1" value={v.city || ''} onChange={(e) => set({ city: e.target.value })} placeholder="SAO PAULO" /></label>
          <label className="block md:col-span-2"><span className="label">Chave PIX</span>
            <input className="input mt-1" value={v.pix_key || ''} onChange={(e) => set({ pix_key: e.target.value })}
              placeholder="CPF, CNPJ, e-mail, telefone ou chave aleatória" />
            <span className="text-xs text-muted mt-1 block">Sua chave PIX é usada para gerar QR Code de pagamento no PDV.</span>
          </label>
        </div>

        <div className="flex items-center gap-3 pt-3 pb-3 border-y border-app mt-4">
          <div className="w-10 h-10 rounded-lg bg-emerald-500/10 grid place-items-center text-emerald-500"><ShieldCheck /></div>
          <div>
            <div className="font-semibold">Certificado A1 (futuro)</div>
            <div className="text-xs text-muted">Necessário para emissão de NFC-e e NF-e.</div>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="block"><span className="label">CSC ID</span>
            <input className="input mt-1" value={v.csc_id || ''} onChange={(e) => set({ csc_id: e.target.value })} /></label>
          <label className="block"><span className="label">CSC Token</span>
            <input className="input mt-1" type="password" value={v.csc_token || ''} onChange={(e) => set({ csc_token: e.target.value })} /></label>
        </div>

        <div className="flex justify-end gap-2 pt-3">
          {saved && <span className="text-emerald-500 text-sm self-center">✓ Salvo!</span>}
          <button onClick={save} className="btn-primary"><Save size={14} /> Salvar</button>
        </div>
      </div>
    </div>
  );
}
