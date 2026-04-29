import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET(_: NextRequest, { params }: { params: { token: string } }) {
  const db = getDb();
  const table = db.prepare('SELECT id FROM tables WHERE token = ?').get(params.token);
  if (!table) return NextResponse.json({ error: 'mesa não encontrada' }, { status: 404 });
  const items = db.prepare(`
    SELECT p.id, p.name, p.description, p.sale_price, p.image, c.name as category_name
    FROM products p LEFT JOIN categories c ON p.category_id = c.id
    WHERE p.active = 1 AND p.sale_price > 0
    ORDER BY c.name, p.name
  `).all();
  return NextResponse.json({ items });
}
