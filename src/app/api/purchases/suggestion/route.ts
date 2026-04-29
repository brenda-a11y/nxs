import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { requireSession } from '@/lib/auth';

export async function GET() {
  requireSession();
  const db = getDb();
  const rows = db.prepare(`
    SELECT p.id, p.name, p.stock, p.min_stock, p.cost_price,
      COALESCE((
        SELECT SUM(si.quantity) FROM sale_items si
        JOIN sales s ON si.sale_id = s.id
        WHERE si.product_id = p.id AND s.status='finalizada'
        AND s.created_at >= datetime('now','-30 days')
      ), 0) as sold30
    FROM products p
    WHERE p.active=1 AND (p.stock <= p.min_stock OR p.stock <= 0)
    ORDER BY (CASE WHEN p.min_stock>0 THEN p.stock/p.min_stock ELSE 99 END) ASC
    LIMIT 50
  `).all() as any[];

  const items = rows.map((r) => {
    const avgDay = (r.sold30 || 0) / 30;
    const reposicao = Math.max(r.min_stock * 2, Math.ceil(avgDay * 14));
    const suggested = Math.max(reposicao - r.stock, Math.ceil(r.min_stock * 1.5));
    return { ...r, suggested };
  });
  return NextResponse.json({ items });
}
