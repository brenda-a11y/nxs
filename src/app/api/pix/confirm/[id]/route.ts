import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { requireSession } from '@/lib/auth';

/**
 * Confirma o recebimento PIX manualmente.
 * Em produção, isto é chamado pelo webhook do gateway (Mercado Pago, AbacatePay, etc.)
 * — substituir esta rota pelo handler do webhook do seu provedor.
 */
export async function POST(_: NextRequest, { params }: { params: { id: string } }) {
  const user = requireSession();
  const db = getDb();
  const row = db.prepare('SELECT * FROM pix_charges WHERE id=?').get(params.id) as any;
  if (!row) return NextResponse.json({ error: 'Cobrança não encontrada' }, { status: 404 });
  if (row.status === 'pago') return NextResponse.json({ ok: true, alreadyPaid: true });

  db.prepare(`UPDATE pix_charges SET status='pago', paid_at=CURRENT_TIMESTAMP WHERE id=?`).run(params.id);
  db.prepare(`INSERT INTO audit_logs (user_id, action, entity, entity_id, details) VALUES (?,?,?,?,?)`)
    .run(user.id, 'pix.confirm', 'pix_charges', params.id, JSON.stringify({ amount: row.amount }));
  return NextResponse.json({ ok: true, paid: true });
}
