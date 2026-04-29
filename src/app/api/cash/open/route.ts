import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { requirePermission } from '@/lib/auth';

export async function POST(req: NextRequest) {
  const user = requirePermission('cash.use');
  const b = await req.json();
  const r = getDb().prepare(`
    INSERT INTO cash_registers (name, opened_by, open_amount, status, opened_at)
    VALUES (?, ?, ?, 'open', CURRENT_TIMESTAMP)
  `).run(b.name || 'Caixa', user.id, Number(b.open_amount) || 0);
  return NextResponse.json({ id: r.lastInsertRowid });
}
