import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { requirePermission } from '@/lib/auth';

export async function GET(req: NextRequest) {
  requirePermission('reports.view');
  const { searchParams } = new URL(req.url);
  const limit = Math.min(Number(searchParams.get('limit') || 50), 200);
  const items = getDb().prepare(`
    SELECT s.*, u.name as user_name, c.name as customer_name
    FROM sales s
    LEFT JOIN users u ON s.user_id = u.id
    LEFT JOIN customers c ON s.customer_id = c.id
    ORDER BY s.created_at DESC LIMIT ?
  `).all(limit);
  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const user = requirePermission('pdv.use');
  const body = await req.json();
  const items = (body.items || []) as Array<any>;
  const payments = (body.payments || []) as Array<any>;
  if (!items.length) return NextResponse.json({ error: 'Sem itens' }, { status: 400 });
  if (!payments.length) return NextResponse.json({ error: 'Sem pagamento' }, { status: 400 });

  const db = getDb();
  const tx = db.transaction(() => {
    const subtotal = items.reduce((s: number, i: any) => s + Number(i.unit_price) * Number(i.quantity) - Number(i.discount || 0), 0);
    const discount = Number(body.discount || 0);
    const surcharge = Number(body.surcharge || 0);
    const total = Math.max(0, subtotal - discount + surcharge);
    const paid = payments.reduce((s: number, p: any) => s + Number(p.amount), 0);
    if (paid + 0.01 < total) throw new Error('Pagamento insuficiente');

    const reg = db.prepare(`SELECT id FROM cash_registers WHERE status='open' ORDER BY id DESC LIMIT 1`).get() as any;
    const sale = db.prepare(`
      INSERT INTO sales (number, register_id, user_id, customer_id, subtotal, discount, surcharge, total, status)
      VALUES (?,?,?,?,?,?,?,?,'finalizada')
    `).run(
      'V' + Date.now().toString().slice(-8), reg?.id ?? null, user.id, body.customer_id ?? null,
      subtotal, discount, surcharge, total,
    );
    const saleId = Number(sale.lastInsertRowid);

    const insItem = db.prepare(`
      INSERT INTO sale_items (sale_id, product_id, description, quantity, unit_price, discount, total)
      VALUES (?,?,?,?,?,?,?)
    `);
    const insMov = db.prepare(`
      INSERT INTO stock_movements (product_id, type, quantity, reason, reference, user_id)
      VALUES (?, 'venda', ?, 'Venda PDV', ?, ?)
    `);
    const updStock = db.prepare(`UPDATE products SET stock = stock - ? WHERE id = ?`);
    for (const it of items) {
      const lineTotal = Number(it.unit_price) * Number(it.quantity) - Number(it.discount || 0);
      insItem.run(saleId, it.product_id, it.description || null, Number(it.quantity), Number(it.unit_price), Number(it.discount || 0), lineTotal);
      insMov.run(it.product_id, Number(it.quantity), `sale:${saleId}`, user.id);
      updStock.run(Number(it.quantity), it.product_id);
    }

    const insPay = db.prepare(`
      INSERT INTO sale_payments (sale_id, method, amount, installments) VALUES (?,?,?,?)
    `);
    for (const p of payments) {
      insPay.run(saleId, p.method, Number(p.amount), Number(p.installments || 1));
      if (p.method === 'fiado' && body.customer_id) {
        db.prepare('UPDATE customers SET credit_balance = credit_balance + ? WHERE id = ?')
          .run(Number(p.amount), body.customer_id);
      }
    }

    if (reg?.id) {
      const cashAmt = payments.filter((p: any) => p.method === 'dinheiro').reduce((s: number, p: any) => s + Number(p.amount), 0);
      if (cashAmt > 0) {
        db.prepare(`INSERT INTO cash_movements (register_id, type, amount, description, user_id) VALUES (?, 'venda', ?, ?, ?)`)
          .run(reg.id, cashAmt, `Venda #${saleId}`, user.id);
      }
    }

    db.prepare(`INSERT INTO audit_logs (user_id, action, entity, entity_id, details) VALUES (?,?,?,?,?)`)
      .run(user.id, 'sale.create', 'sales', saleId, JSON.stringify({ total }));

    return { id: saleId, total, subtotal, discount, surcharge };
  });

  try {
    const sale = tx();
    return NextResponse.json({ sale });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}
