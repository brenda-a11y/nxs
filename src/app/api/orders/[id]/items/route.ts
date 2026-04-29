import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { requirePermission } from '@/lib/auth';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  requirePermission('tables.use');
  const b = await req.json();
  const db = getDb();
  const total = Number(b.quantity) * Number(b.unit_price);
  db.prepare(`
    INSERT INTO order_items (order_id, product_id, quantity, unit_price, total, destination)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(params.id, b.product_id, Number(b.quantity), Number(b.unit_price), total, b.destination || null);
  const tot = (db.prepare('SELECT COALESCE(SUM(total),0) as t FROM order_items WHERE order_id=?').get(params.id) as any).t;
  db.prepare('UPDATE orders SET total = ? WHERE id = ?').run(tot, params.id);
  return NextResponse.json({ ok: true });
}
