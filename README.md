# NexusERP PDV

ERP + PDV completo para pequenos e médios comércios — **mercados, padarias, bares, lanchonetes, conveniências, adegas, restaurantes pequenos e lojas em geral**. Roda **100% localmente** no computador do cliente, com banco SQLite e empacotamento Windows.

> **Profissional · Modular · Pronto para venda como software/licença.**

---

## ✨ Principais módulos

| Módulo | Funcionalidades |
|---|---|
| **Login & RBAC** | 5 papéis (admin, gerente, caixa, estoque, financeiro), permissões granulares, sessão persistente, auditoria |
| **Dashboard** | KPIs em tempo real, gráficos (vendas, mix de pagamento), top produtos, estoque crítico, **insights de IA** |
| **PDV** | Frente de caixa otimizada, leitura de código de barras, atalhos por teclado (F2/F4/F6/F8), múltiplas formas de pagamento, divisão, troco, modo touch |
| **Produtos** | NCM, CEST, CFOP, CST, custo, venda, margem, estoque mín., localização, fiscal completo |
| **Estoque inteligente** | Entradas/saídas, ajustes, perdas, transferências, alertas, **previsão de reposição com IA** |
| **Compras** | Cadastro manual, **importação automática de XML de NF-e**, atualização de custo, sugestão IA |
| **Financeiro** | Contas a pagar/receber, fluxo de caixa 30 dias, **DRE**, conciliação |
| **Fiscal** | Estrutura preparada para **NFC-e, NF-e, SAT/MFE, MDF-e** com certificado A1 |
| **Clientes** | CPF/CNPJ, fidelidade, **cashback**, limite de fiado, histórico, aniversariantes |
| **Fornecedores** | Cadastro completo + histórico de compras |
| **Relatórios** | Vendas por período/operador/produto/categoria, lucro, **Curva ABC**, exportação CSV/Excel + PDF |
| **IA Assistente** | Chat inteligente, insights automáticos, previsões, com Gemini ou Ollama (local, gratuito) |
| **Bares & Restaurantes** | Mesas e comandas, áreas (salão, varanda, balcão), impressão por setor, **QR Code por mesa** |
| **App Garçom (mobile)** | Interface mobile-first em `/garcom` para anotar pedidos no celular, alertas de chamada |
| **Cardápio Digital** | Cliente escaneia QR da mesa em `/cardapio/[token]` (sem login) e pede direto |
| **KDS Cozinha** | Tela `/cozinha` recebe pedidos em tempo real, separa Cozinha/Bar, som de notificação, alerta de demora |
| **PIX com QR Code** | Gera BR Code padrão Banco Central, polling automático, integração para gateway real (Mercado Pago, AbacatePay, etc.) |
| **Multi-caixa** | Abertura/fechamento, sangria, suprimento, conferência |
| **Hardware** | Impressora térmica ESC/POS, gaveta automática, leitor de barras, balança Toledo/Filizola |
| **Backup & Segurança** | Backup local automático, criptografia de senhas (bcrypt), logs de auditoria |

---

## 🚀 Stack

- **Frontend & Backend:** Next.js 14 (App Router) · TypeScript · React 18
- **UI:** Tailwind CSS + Lucide Icons + Recharts (modo claro/escuro premium)
- **Banco:** SQLite via `better-sqlite3` (zero-config, 100% local)
- **Auth:** sessões cookie + bcrypt + RBAC
- **IA:** Google Gemini API (gratuito) **ou** Ollama (local, gratuito) **ou** heurísticas embutidas
- **Empacotamento:** Electron + Electron Builder (NSIS para Windows)

---

## 📦 Instalação (modo desenvolvimento)

```bash
# 1. Instalar dependências
npm install

# 2. Copiar configuração
cp .env.example .env

# 3. (Opcional) Gerar dados de exemplo para o dashboard
npm run db:init     # inicializa schema + cria admin/caixa
npm run db:seed     # popula 14 dias de vendas fictícias

# 4. Rodar em desenvolvimento
npm run dev
# → http://localhost:3535
```

### Login padrão

| Usuário | Senha | Papel |
|---|---|---|
| `admin` | `admin` | Acesso total |
| `caixa` | `caixa` | Apenas PDV |

> Altere as senhas após o primeiro login em **Usuários**.

---

## 🤖 Configurando IA (opcional)

Edite `.env`:

```env
# Opção 1 — Gemini (gratuito, requer chave em aistudio.google.com)
AI_PROVIDER=gemini
GEMINI_API_KEY=AIzaSyC...

# Opção 2 — Ollama local (gratuito, sem internet)
AI_PROVIDER=ollama
# instale https://ollama.com e rode: ollama pull llama3.2

# Opção 3 — sem IA externa (heurística embutida funciona normalmente)
AI_PROVIDER=none
```

Reinicie o servidor após alterar o `.env`.

---

## 🧾 Habilitando emissão fiscal

1. Acesse **Empresa**, preencha CNPJ, IE, endereço e regime tributário.
2. Acesse **Configurações → Fiscal**, suba seu certificado A1 (`.pfx`) e informe a senha.
3. Em **Configurações → PDV**, ative a emissão automática de **NFC-e**.

A integração com SEFAZ é desenhada para ser plugada via biblioteca brasileira (ex.: `node-sped-nfe`, `acbr`, ou serviço como `enotas`/`focus`). A estrutura de tabelas (`sales.fiscal_doc`, `sales.fiscal_status`) e os campos NCM/CFOP/CST nos produtos já estão prontos.

---

## 🏪 Configuração de hardware

Em **Configurações → Hardware**:

- **Impressora térmica:** nome no Windows (ex: `EPSON TM-T20`), 80mm ou 58mm.
- **Gaveta:** abre via comando ESC/POS pulse após cada venda.
- **Leitor de código de barras:** funciona como teclado — basta o foco estar no PDV.
- **Balança:** porta serial (COM3 padrão), Toledo / Filizola / Urano.

---

## 📦 Empacotando como instalador Windows

```bash
npm run electron:build
```

Saída em `dist/NexusERP PDV Setup.exe` — instalador NSIS pronto para distribuir.

---

## 🗂 Estrutura de pastas

```
.
├── src/
│   ├── app/                    # Rotas Next.js (App Router)
│   │   ├── (app)/              # Área autenticada
│   │   │   ├── dashboard/      # Dashboard + IA
│   │   │   ├── pdv/            # Frente de caixa
│   │   │   ├── produtos/       # CRUD de produtos
│   │   │   ├── estoque/        # Movimentações
│   │   │   ├── clientes/
│   │   │   ├── fornecedores/
│   │   │   ├── compras/        # Inclui import XML NF-e
│   │   │   ├── financeiro/     # Pagar, receber, fluxo, DRE
│   │   │   ├── fiscal/
│   │   │   ├── relatorios/     # Vendas, lucro, curva ABC
│   │   │   ├── ia/             # Assistente IA chat
│   │   │   ├── restaurante/    # Mesas e comandas
│   │   │   ├── caixas/         # Multi-caixa
│   │   │   ├── usuarios/
│   │   │   ├── empresa/
│   │   │   └── configuracoes/
│   │   ├── api/                # Rotas REST internas
│   │   └── page.tsx            # Login
│   ├── components/
│   ├── lib/
│   │   ├── db.ts               # SQLite + schema + seed
│   │   ├── auth.ts             # Sessões + RBAC
│   │   ├── ai.ts               # Gemini/Ollama/heurística
│   │   ├── queries.ts          # Queries do dashboard
│   │   ├── hardware.ts         # ESC/POS + balança
│   │   └── utils.ts
├── scripts/
│   ├── init-db.ts
│   └── seed.ts
├── data/                       # nexus.db criado em runtime
├── main.js                     # Electron main process
├── preload.js                  # Bridge Electron ↔ web
└── package.json
```

---

## 🔐 Modelo de permissões

Cada papel vê apenas seus menus no sidebar e é redirecionado para a tela inicial certa após o login:

| Papel | Tela inicial | Pode acessar |
|---|---|---|
| **Administrador** | Dashboard | Tudo |
| **Gerente** | Dashboard | Tudo, exceto criação/exclusão de usuários |
| **Operador de Caixa** | PDV | PDV, Mesas, Caixa, Clientes |
| **Estoquista** | Produtos | Produtos, Estoque, Compras, Fornecedores |
| **Financeiro** | Financeiro | Financeiro, Relatórios, Clientes (ver), Fornecedores (ver) |
| **Garçom** | App Garçom Mobile | Garçom, Mesas, Clientes |
| **Cozinha / Bar** | KDS | Apenas o painel da cozinha |

Permissões adicionais podem ser anexadas a usuários individuais via campo JSON `permissions`.

### 🍽️ Fluxo restaurante completo

1. **Gerente** cadastra mesas em `/restaurante`
2. **Cliente** escaneia QR da mesa → abre `/cardapio/[token]` no celular (sem login)
3. **Cliente** monta o pedido no cardápio digital → envia
4. **Cozinha** recebe na tela `/cozinha` (KDS) com alerta sonoro
5. **Garçom** acompanha em `/garcom` no celular, recebe alerta quando cliente aperta "Chamar Garçom"
6. **Caixa** fecha a comanda em `/restaurante` ou `/pdv` → vira venda

### 💸 Fluxo PIX no PDV

1. No PDV, escolha forma de pagamento **PIX** → clique **"Gerar QR"**
2. QR Code aparece na tela do operador
3. Cliente escaneia com app bancário e paga
4. Sistema verifica status a cada 2,5s automaticamente
5. Quando confirmado, a venda é finalizada

> **Em produção** com confirmação automática real, integre com gateway (Mercado Pago, AbacatePay, Asaas, Efí, Sicoob). Substitua a rota `/api/pix/confirm/[id]` pelo handler do webhook do seu provedor. A estrutura `pix_charges` já está pronta.

---

## 📊 Diferenciais premium incluídos

- ✅ Curva ABC automática
- ✅ Sugestão inteligente de compra (baseada em vendas dos últimos 30 dias)
- ✅ Previsão de fluxo de caixa em 30 dias
- ✅ DRE mensal com lucro líquido
- ✅ Mix de pagamentos com gráfico
- ✅ Multi-caixa com sangria/suprimento
- ✅ Insights de IA personalizáveis
- ✅ Auditoria completa
- ✅ Tema claro/escuro premium

---

## 💼 Comercialização

Este sistema foi desenhado para ser **vendido como software/licença**. Sugestões:

- **Plano Básico:** 1 caixa, módulos essenciais — R$ 79/mês ou R$ 1.490 vitalícia
- **Plano Comércio:** Multi-caixa, fiscal, IA — R$ 149/mês ou R$ 2.490 vitalícia
- **Plano Restaurante:** + mesas, comandas, KDS — R$ 199/mês ou R$ 2.990 vitalícia
- **White-label:** licenciamento OEM mediante negociação.

---

## 📜 Licença

© NexusERP PDV — Todos os direitos reservados. Software comercial.

Para integração de provedores fiscais (SEFAZ), consulte ACBr, enotas, focus-NFe ou implementação direta.
