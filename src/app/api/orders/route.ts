import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { requirePermission } from '@/lib/auth';

export async function POST(req: NextRequest) {
  requirePermission('tables.use');
  const b = await req.json();
  const db = getDb();
  const r = db.prepare(`
    INSERT INTO orders (table_id, type, customer_id, status) VALUES (?, ?, ?, 'aberto')
  `).run(b.table_id || null, b.type || 'mesa', b.customer_id || null);
  const orderId = Number(r.lastInsertRowid);
  if (b.table_id) {
    db.prepare(`UPDATE tables SET status='ocupada', current_order_id=? WHERE id=?`).run(orderId, b.table_id);
  }
  const order = { id: orderId, table_id: b.table_id, total: 0, items: [] };
  return NextResponse.json({ order });
}
