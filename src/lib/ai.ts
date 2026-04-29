import 'server-only';

export type AIProvider = 'gemini' | 'ollama' | 'none';

export function getProvider(): AIProvider {
  const p = (process.env.AI_PROVIDER || 'none').toLowerCase();
  if (p === 'gemini' && process.env.GEMINI_API_KEY) return 'gemini';
  if (p === 'ollama') return 'ollama';
  return 'none';
}

export interface AIInsight {
  title: string;
  message: string;
  severity: 'info' | 'success' | 'warning' | 'danger';
  category: 'estoque' | 'financeiro' | 'vendas' | 'oportunidade' | 'geral';
}

export async function generateInsights(context: Record<string, unknown>): Promise<AIInsight[]> {
  const provider = getProvider();
  const prompt = buildPrompt(context);

  try {
    if (provider === 'gemini') return await callGemini(prompt);
    if (provider === 'ollama') return await callOllama(prompt);
  } catch (e) {
    console.error('[AI] erro:', e);
  }
  return fallbackInsights(context);
}

function buildPrompt(ctx: Record<string, unknown>): string {
  return `Você é um analista de varejo brasileiro. Com base nos dados a seguir do ERP de um pequeno comércio,
gere de 3 a 6 insights práticos, curtos e acionáveis (máx 140 caracteres cada).
Retorne APENAS um JSON válido no formato:
[{"title":"...","message":"...","severity":"info|success|warning|danger","category":"estoque|financeiro|vendas|oportunidade|geral"}]

Dados:
${JSON.stringify(ctx, null, 2)}
`;
}

async function callGemini(prompt: string): Promise<AIInsight[]> {
  const { GoogleGenerativeAI } = await import('@google/generative-ai');
  const ai = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
  const model = ai.getGenerativeModel({ model: process.env.GEMINI_MODEL || 'gemini-2.0-flash-exp' });
  const res = await model.generateContent(prompt);
  return parseJSON(res.response.text());
}

async function callOllama(prompt: string): Promise<AIInsight[]> {
  const url = (process.env.OLLAMA_BASE_URL || 'http://localhost:11434') + '/api/generate';
  const res = await fetch(url, {
    method: 'POST',
    body: JSON.stringify({
      model: process.env.OLLAMA_MODEL || 'llama3.2',
      prompt, stream: false, format: 'json',
    }),
  });
  const data = await res.json();
  return parseJSON(data.response);
}

function parseJSON(text: string): AIInsight[] {
  const m = text.match(/\[[\s\S]*\]/);
  if (!m) return [];
  try {
    const arr = JSON.parse(m[0]);
    if (!Array.isArray(arr)) return [];
    return arr.slice(0, 6);
  } catch { return []; }
}

function fallbackInsights(ctx: any): AIInsight[] {
  const out: AIInsight[] = [];
  const lowStock = (ctx.lowStock || []) as any[];
  const topSelling = (ctx.topSelling || []) as any[];
  const todaySales = Number(ctx.todaySales || 0);
  const yesterdaySales = Number(ctx.yesterdaySales || 0);
  const overdue = Number(ctx.overdueCount || 0);

  if (lowStock.length) {
    out.push({
      title: 'Estoque crítico',
      message: `${lowStock.length} produto(s) abaixo do mínimo. Ex.: ${lowStock.slice(0, 3).map((p) => p.name).join(', ')}.`,
      severity: 'warning', category: 'estoque',
    });
  }
  if (topSelling[0]) {
    out.push({
      title: 'Campeão de vendas',
      message: `${topSelling[0].name} é o produto mais vendido — considere uma promoção combinada para aumentar ticket.`,
      severity: 'success', category: 'oportunidade',
    });
  }
  if (yesterdaySales > 0 && todaySales > yesterdaySales * 1.1) {
    out.push({
      title: 'Vendas em alta',
      message: `Hoje você está ${(((todaySales / yesterdaySales) - 1) * 100).toFixed(0)}% acima de ontem.`,
      severity: 'success', category: 'vendas',
    });
  } else if (yesterdaySales > 0 && todaySales < yesterdaySales * 0.7) {
    out.push({
      title: 'Vendas em queda',
      message: `Hoje você está ${(((todaySales / yesterdaySales) - 1) * 100).toFixed(0)}% em relação a ontem. Avalie ações.`,
      severity: 'warning', category: 'vendas',
    });
  }
  if (overdue > 0) {
    out.push({
      title: 'Contas em atraso',
      message: `Existem ${overdue} contas em atraso. Priorize a renegociação para evitar juros.`,
      severity: 'danger', category: 'financeiro',
    });
  }
  if (out.length === 0) {
    out.push({
      title: 'Tudo em ordem',
      message: 'Nenhum alerta crítico. Continue acompanhando KPIs e cadastros.',
      severity: 'info', category: 'geral',
    });
  }
  return out;
}
