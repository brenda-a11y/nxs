import { NextRequest, NextResponse } from 'next/server';
import { getProvider } from '@/lib/ai';
import { dashboardSummary } from '@/lib/queries';
import { requireSession } from '@/lib/auth';

export async function POST(req: NextRequest) {
  requireSession();
  const { question } = await req.json();
  const provider = getProvider();
  const ctx = dashboardSummary();

  const baseContext = {
    vendasHoje: ctx.todaySales.total,
    vendasOntem: ctx.yesterdayTotal,
    vendasMes: ctx.monthSales.total,
    ticketMedio: ctx.ticket,
    lucroEstimadoMes: ctx.estimatedProfit,
    contasAPagar: ctx.payable,
    contasAReceber: ctx.receivable,
    contasEmAtraso: ctx.overdueCount,
    maisVendidos: ctx.topSelling.slice(0, 8).map((p: any) => ({ nome: p.name, qtd: p.qty, total: p.total })),
    estoqueCritico: ctx.lowStock.slice(0, 10).map((p: any) => ({ nome: p.name, atual: p.stock, minimo: p.min_stock })),
  };

  if (provider === 'none') {
    return NextResponse.json({ answer: heuristicAnswer(question, baseContext) });
  }

  try {
    const prompt = `Você é um assistente de varejo brasileiro especializado em ERP de pequenos comércios.
Responda em português, de forma direta, com no máximo 4 parágrafos curtos. Use os dados a seguir:

DADOS DO COMÉRCIO:
${JSON.stringify(baseContext, null, 2)}

PERGUNTA: ${question}`;

    if (provider === 'gemini') {
      const { GoogleGenerativeAI } = await import('@google/generative-ai');
      const ai = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
      const model = ai.getGenerativeModel({ model: process.env.GEMINI_MODEL || 'gemini-2.0-flash-exp' });
      const r = await model.generateContent(prompt);
      return NextResponse.json({ answer: r.response.text() });
    }
    if (provider === 'ollama') {
      const url = (process.env.OLLAMA_BASE_URL || 'http://localhost:11434') + '/api/generate';
      const r = await fetch(url, {
        method: 'POST',
        body: JSON.stringify({ model: process.env.OLLAMA_MODEL || 'llama3.2', prompt, stream: false }),
      });
      const j = await r.json();
      return NextResponse.json({ answer: j.response });
    }
  } catch (e: any) {
    return NextResponse.json({ answer: 'Erro ao consultar IA: ' + e.message + '\n\n' + heuristicAnswer(question, baseContext) });
  }
  return NextResponse.json({ answer: heuristicAnswer(question, baseContext) });
}

function heuristicAnswer(q: string, ctx: any): string {
  const lower = q.toLowerCase();
  if (lower.includes('comprar') || lower.includes('repor')) {
    if (!ctx.estoqueCritico.length) return 'Seu estoque está saudável. Nenhum produto está abaixo do mínimo no momento.';
    return `Considere repor com prioridade:\n${ctx.estoqueCritico.map((p: any) => `• ${p.nome} (atual ${p.atual}, mínimo ${p.minimo})`).join('\n')}`;
  }
  if (lower.includes('ticket')) {
    return `Seu ticket médio hoje é R$ ${ctx.ticketMedio.toFixed(2)}. Para aumentar:\n• Crie combos com os mais vendidos.\n• Ofereça produtos complementares no caixa.\n• Treine o operador para sugestão de venda casada.`;
  }
  if (lower.includes('mais vendido') || lower.includes('top')) {
    return `Top produtos do mês:\n${ctx.maisVendidos.slice(0, 5).map((p: any, i: number) => `${i + 1}. ${p.nome} — ${p.qtd} un · R$ ${Number(p.total).toFixed(2)}`).join('\n')}`;
  }
  if (lower.includes('lucro') || lower.includes('margem')) {
    return `Lucro estimado no mês: R$ ${ctx.lucroEstimadoMes.toFixed(2)}. Vendas no mês: R$ ${ctx.vendasMes.toFixed(2)}. Margem média ≈ ${ctx.vendasMes > 0 ? ((ctx.lucroEstimadoMes / ctx.vendasMes) * 100).toFixed(1) : 0}%.`;
  }
  if (lower.includes('atras') || lower.includes('financ')) {
    return `Contas a pagar: R$ ${ctx.contasAPagar.toFixed(2)} · A receber: R$ ${ctx.contasAReceber.toFixed(2)}. Em atraso: ${ctx.contasEmAtraso}. ${ctx.contasEmAtraso > 0 ? 'Priorize a quitação para evitar juros.' : 'Tudo em dia!'}`;
  }
  return `Resumo:\n• Vendas hoje: R$ ${ctx.vendasHoje.toFixed(2)}\n• Vendas no mês: R$ ${ctx.vendasMes.toFixed(2)}\n• Ticket médio: R$ ${ctx.ticketMedio.toFixed(2)}\n• Estoque crítico: ${ctx.estoqueCritico.length} item(ns)\n• Contas em atraso: ${ctx.contasEmAtraso}\n\nDica: configure GEMINI_API_KEY ou Ollama em .env para análises mais profundas.`;
}
