import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { requireSession } from '@/lib/auth';

export async function GET(_: NextRequest, { params }: { params: { id: string } }) {
  requireSession();
  const row = getDb().prepare('SELECT id, txid, amount, status, paid_at, expires_at FROM pix_charges WHERE id=?').get(params.id);
  if (!row) return NextResponse.json({ error: 'Cobrança não encontrada' }, { status: 404 });
  return NextResponse.json(row);
}
