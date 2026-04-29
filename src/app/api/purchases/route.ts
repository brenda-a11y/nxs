import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { requireSession, requirePermission } from '@/lib/auth';

export async function GET() {
  requireSession();
  const items = getDb().prepare(`
    SELECT p.*, s.name as supplier_name FROM purchases p
    LEFT JOIN suppliers s ON p.supplier_id = s.id
    ORDER BY p.created_at DESC LIMIT 200
  `).all();
  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const user = requirePermission('purchases.create');
  const b = await req.json();
  const db = getDb();
  const tx = db.transaction(() => {
    const total = (b.items || []).reduce((s: number, i: any) => s + Number(i.quantity) * Number(i.unit_cost), 0);
    const r = db.prepare(`
      INSERT INTO purchases (supplier_id, number, invoice_key, total, status)
      VALUES (?, ?, ?, ?, 'recebida')
    `).run(b.supplier_id || null, b.number || null, b.invoice_key || null, total);
    const pid = Number(r.lastInsertRowid);
    const insIt = db.prepare(`
      INSERT INTO purchase_items (purchase_id, product_id, quantity, unit_cost, total) VALUES (?,?,?,?,?)
    `);
    const updProd = db.prepare(`UPDATE products SET stock = stock + ?, cost_price = ? WHERE id = ?`);
    const insMov = db.prepare(`
      INSERT INTO stock_movements (product_id, type, quantity, cost, reason, reference, user_id)
      VALUES (?, 'entrada', ?, ?, 'Compra', ?, ?)
    `);
    for (const it of (b.items || [])) {
      const lt = Number(it.quantity) * Number(it.unit_cost);
      insIt.run(pid, it.product_id, Number(it.quantity), Number(it.unit_cost), lt);
      updProd.run(Number(it.quantity), Number(it.unit_cost), it.product_id);
      insMov.run(it.product_id, Number(it.quantity), Number(it.unit_cost), `purchase:${pid}`, user.id);
    }
    return { id: pid, total };
  });
  try { return NextResponse.json({ purchase: tx() }); }
  catch (e: any) { return NextResponse.json({ error: e.message }, { status: 400 }); }
}
