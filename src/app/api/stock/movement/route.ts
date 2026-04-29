import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { requirePermission } from '@/lib/auth';

export async function POST(req: NextRequest) {
  const user = requirePermission('stock.edit');
  const b = await req.json();
  const db = getDb();
  const tx = db.transaction(() => {
    const product = db.prepare('SELECT id, stock FROM products WHERE id = ?').get(b.product_id) as any;
    if (!product) throw new Error('Produto não encontrado');
    let delta = Number(b.quantity);
    if (b.type === 'ajuste') delta = delta - product.stock;
    if (b.type === 'saida' || b.type === 'perda') delta = -Math.abs(delta);
    if (b.type === 'entrada') delta = Math.abs(delta);
    db.prepare(`
      INSERT INTO stock_movements (product_id, type, quantity, reason, user_id)
      VALUES (?, ?, ?, ?, ?)
    `).run(product.id, b.type, delta, b.reason || null, user.id);
    db.prepare('UPDATE products SET stock = stock + ? WHERE id = ?').run(delta, product.id);
  });
  try { tx(); return NextResponse.json({ ok: true }); }
  catch (e: any) { return NextResponse.json({ error: e.message }, { status: 400 }); }
}
