import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { requireSession, requirePermission } from '@/lib/auth';

export async function GET() {
  requireSession();
  const items = getDb().prepare(`
    SELECT id, number, area, status, current_order_id, token, call_waiter, call_at
    FROM tables ORDER BY number
  `).all();
  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  requirePermission('tables.create');
  const b = await req.json();
  const token = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  const r = getDb().prepare('INSERT INTO tables (number, area, status, token) VALUES (?, ?, ?, ?)')
    .run(b.number, b.area || null, 'livre', token);
  return NextResponse.json({ id: r.lastInsertRowid, token });
}
