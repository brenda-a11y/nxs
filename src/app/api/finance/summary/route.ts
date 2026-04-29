import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { requirePermission } from '@/lib/auth';

export async function GET() {
  requirePermission('finance.view');
  const db = getDb();
  const flow: Array<{ date: string; income: number; expense: number; balance: number }> = [];
  let running = 0;
  for (let i = 0; i < 30; i++) {
    const d = new Date(); d.setDate(d.getDate() + i);
    const iso = d.toISOString().slice(0, 10);
    const inc = (db.prepare(`SELECT COALESCE(SUM(amount),0) as v FROM finance_entries WHERE type='receber' AND status IN ('pendente','atrasado') AND due_date = ?`).get(iso) as any).v;
    const exp = (db.prepare(`SELECT COALESCE(SUM(amount),0) as v FROM finance_entries WHERE type='pagar' AND status IN ('pendente','atrasado') AND due_date = ?`).get(iso) as any).v;
    running += inc - exp;
    flow.push({ date: iso, income: inc, expense: exp, balance: running });
  }

  const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);
  const revenue = (db.prepare(`SELECT COALESCE(SUM(total),0) as v FROM sales WHERE status='finalizada' AND created_at >= ?`).get(monthStart.toISOString()) as any).v;
  const cogs = (db.prepare(`
    SELECT COALESCE(SUM(p.cost_price * si.quantity),0) as v
    FROM sale_items si JOIN products p ON p.id = si.product_id
    JOIN sales s ON si.sale_id = s.id
    WHERE s.status='finalizada' AND s.created_at >= ?
  `).get(monthStart.toISOString()) as any).v;
  const expenses = (db.prepare(`SELECT COALESCE(SUM(amount),0) as v FROM finance_entries WHERE type='pagar' AND status='pago' AND paid_date >= ?`).get(monthStart.toISOString().slice(0, 10)) as any).v;
  const taxes = revenue * 0.06;
  const gross = revenue - cogs;
  const operating = gross - expenses;
  const net = operating - taxes;

  return NextResponse.json({ flow, dre: { revenue, cogs, gross, expenses, operating, taxes, net } });
}
