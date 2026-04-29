import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { requireSession } from '@/lib/auth';

export async function GET(_: NextRequest, { params }: { params: { id: string } }) {
  requireSession();
  const db = getDb();
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(params.id) as any;
  if (!order) return NextResponse.json({ error: 'não encontrado' }, { status: 404 });
  const items = db.prepare(`
    SELECT oi.*, p.name as product_name FROM order_items oi
    JOIN products p ON oi.product_id = p.id WHERE oi.order_id = ?
  `).all(params.id);
  order.items = items;
  order.total = (items as any[]).reduce((s, i) => s + i.total, 0);
  return NextResponse.json({ order });
}
