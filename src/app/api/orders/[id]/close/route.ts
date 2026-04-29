import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { requirePermission } from '@/lib/auth';

export async function POST(_: NextRequest, { params }: { params: { id: string } }) {
  const user = requirePermission('tables.use');
  const db = getDb();
  const tx = db.transaction(() => {
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(params.id) as any;
    if (!order) throw new Error('Comanda não encontrada');
    const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(params.id) as any[];
    const subtotal = items.reduce((s, i) => s + i.total, 0);

    const sale = db.prepare(`
      INSERT INTO sales (number, user_id, customer_id, subtotal, total, status)
      VALUES (?, ?, ?, ?, ?, 'finalizada')
    `).run('M' + Date.now().toString().slice(-8), user.id, order.customer_id ?? null, subtotal, subtotal);

    const insSi = db.prepare(`
      INSERT INTO sale_items (sale_id, product_id, description, quantity, unit_price, total)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const insMv = db.prepare(`
      INSERT INTO stock_movements (product_id, type, quantity, reason, reference, user_id)
      VALUES (?, 'venda', ?, 'Comanda', ?, ?)
    `);
    const updStk = db.prepare('UPDATE products SET stock = stock - ? WHERE id = ?');
    for (const it of items) {
      insSi.run(sale.lastInsertRowid, it.product_id, null, it.quantity, it.unit_price, it.total);
      insMv.run(it.product_id, it.quantity, `order:${order.id}`, user.id);
      updStk.run(it.quantity, it.product_id);
    }
    db.prepare(`INSERT INTO sale_payments (sale_id, method, amount) VALUES (?, 'dinheiro', ?)`).run(sale.lastInsertRowid, subtotal);

    db.prepare(`UPDATE orders SET status='fechado', closed_at=CURRENT_TIMESTAMP WHERE id=?`).run(params.id);
    if (order.table_id) {
      db.prepare(`UPDATE tables SET status='livre', current_order_id=NULL WHERE id=?`).run(order.table_id);
    }
  });
  try { tx(); return NextResponse.json({ ok: true }); }
  catch (e: any) { return NextResponse.json({ error: e.message }, { status: 400 }); }
}
