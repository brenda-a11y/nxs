import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { requirePermission } from '@/lib/auth';

export async function POST(req: NextRequest) {
  const user = requirePermission('cash.use');
  const b = await req.json();
  getDb().prepare(`
    INSERT INTO cash_movements (register_id, type, amount, description, user_id) VALUES (?, ?, ?, ?, ?)
  `).run(b.register_id, b.type, Number(b.amount), b.description || null, user.id);
  return NextResponse.json({ ok: true });
}
