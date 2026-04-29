import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { requireSession } from '@/lib/auth';

export async function GET() {
  requireSession();
  const db = getDb();
  const items = db.prepare(`
    SELECT r.*,
      (SELECT COALESCE(SUM(amount),0) FROM cash_movements WHERE register_id = r.id AND type='venda') as sales_cash,
      (SELECT COALESCE(SUM(amount),0) FROM cash_movements WHERE register_id = r.id AND type='suprimento') as supr,
      (SELECT COALESCE(SUM(amount),0) FROM cash_movements WHERE register_id = r.id AND type='sangria') as sang
    FROM cash_registers r ORDER BY id DESC LIMIT 50
  `).all() as any[];
  for (const r of items) r.expected = r.open_amount + (r.sales_cash || 0) + (r.supr || 0) - (r.sang || 0);
  return NextResponse.json({ items });
}
