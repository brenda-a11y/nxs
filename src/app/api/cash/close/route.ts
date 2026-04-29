import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { requirePermission } from '@/lib/auth';

export async function POST(req: NextRequest) {
  const user = requirePermission('cash.use');
  const b = await req.json();
  const db = getDb();
  const reg = db.prepare('SELECT * FROM cash_registers WHERE id = ?').get(b.register_id) as any;
  if (!reg) return NextResponse.json({ error: 'caixa não encontrado' }, { status: 404 });
  const movs = db.prepare(`
    SELECT type, COALESCE(SUM(amount),0) as v FROM cash_movements WHERE register_id=? GROUP BY type
  `).all(b.register_id) as any[];
  const map = Object.fromEntries(movs.map((m) => [m.type, m.v]));
  const expected = reg.open_amount + (map.venda || 0) + (map.suprimento || 0) - (map.sangria || 0);
  db.prepare(`
    UPDATE cash_registers SET status='closed', closed_by=?, close_amount=?, expected_amount=?, closed_at=CURRENT_TIMESTAMP WHERE id=?
  `).run(user.id, Number(b.close_amount) || 0, expected, b.register_id);
  return NextResponse.json({ ok: true });
}
