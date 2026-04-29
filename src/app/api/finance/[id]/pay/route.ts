import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { requirePermission } from '@/lib/auth';

export async function POST(_: NextRequest, { params }: { params: { id: string } }) {
  requirePermission('finance.edit');
  getDb().prepare(`
    UPDATE finance_entries SET status='pago', paid_date=date('now') WHERE id=?
  `).run(params.id);
  return NextResponse.json({ ok: true });
}
