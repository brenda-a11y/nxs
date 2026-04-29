import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { requireSession } from '@/lib/auth';

const VALID = ['pendente', 'preparando', 'pronto', 'entregue', 'cancelado'];

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  requireSession();
  const { status } = await req.json();
  if (!VALID.includes(status)) return NextResponse.json({ error: 'status inválido' }, { status: 400 });
  getDb().prepare('UPDATE order_items SET status=? WHERE id=?').run(status, params.id);
  return NextResponse.json({ ok: true });
}
