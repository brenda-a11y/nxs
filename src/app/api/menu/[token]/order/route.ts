import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function POST(req: NextRequest, { params }: { params: { token: string } }) {
  const { items, notes } = await req.json();
  if (!Array.isArray(items) || !items.length) {
    return NextResponse.json({ error: 'pedido vazio' }, { status: 400 });
  }
  const db = getDb();
  const table = db.prepare('SELECT * FROM tables WHERE token = ?').get(params.token) as any;
  if (!table) return NextResponse.json({ error: 'mesa inválida' }, { status: 404 });

  const tx = db.transaction(() => {
    let orderId = table.current_order_id;
    if (!orderId) {
      const r = db.prepare(`
        INSERT INTO orders (table_id, type, status) VALUES (?, 'mesa', 'aberto')
      `).run(table.id);
      orderId = Number(r.lastInsertRowid);
      db.prepare(`UPDATE tables SET status='ocupada', current_order_id=? WHERE id=?`).run(orderId, table.id);
    }

    const insIt = db.prepare(`
      INSERT INTO order_items (order_id, product_id, quantity, unit_price, total, destination, status, notes)
      VALUES (?, ?, ?, ?, ?, ?, 'pendente', ?)
    `);
    for (const it of items) {
      const prod = db.prepare(`
        SELECT p.id, p.sale_price, c.name as category_name FROM products p
        LEFT JOIN categories c ON p.category_id = c.id WHERE p.id = ? AND p.active = 1
      `).get(it.product_id) as any;
      if (!prod) continue;
      const cat = (prod.category_name || '').toLowerCase();
      const dest = (cat.includes('beb') || cat.includes('cerv') || cat.includes('drink') || cat.includes('vinho')) ? 'bar' : 'cozinha';
      const qty = Math.max(1, Number(it.quantity) || 1);
      const total = qty * Number(prod.sale_price);
      insIt.run(orderId, prod.id, qty, Number(prod.sale_price), total, dest, notes || null);
    }
    const tot = (db.prepare('SELECT COALESCE(SUM(total),0) as t FROM order_items WHERE order_id=?').get(orderId) as any).t;
    db.prepare('UPDATE orders SET total = ? WHERE id = ?').run(tot, orderId);
    return { orderId, total: tot };
  });
  return NextResponse.json(tx());
}
