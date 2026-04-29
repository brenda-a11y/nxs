import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { requireSession } from '@/lib/auth';

export async function GET(req: NextRequest) {
  requireSession();
  const dest = new URL(req.url).searchParams.get('dest');
  const db = getDb();
  let sql = `
    SELECT oi.id, oi.product_id, oi.quantity, oi.unit_price, oi.total,
           oi.destination, oi.status, oi.notes,
           p.name as product_name,
           o.id as order_id, o.created_at as order_at,
           t.number as table_number, t.area as table_area
    FROM order_items oi
    JOIN orders o ON oi.order_id = o.id
    JOIN products p ON oi.product_id = p.id
    LEFT JOIN tables t ON o.table_id = t.id
    WHERE oi.status IN ('pendente','preparando','pronto')
      AND o.status = 'aberto'
  `;
  const params: any[] = [];
  if (dest && dest !== 'todos') {
    sql += ` AND oi.destination = ?`;
    params.push(dest);
  }
  sql += ` ORDER BY oi.id ASC LIMIT 200`;
  const items = db.prepare(sql).all(...params);
  return NextResponse.json({ items });
}
