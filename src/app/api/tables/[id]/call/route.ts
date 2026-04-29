import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { requireSession } from '@/lib/auth';

export async function POST(_: NextRequest, { params }: { params: { id: string } }) {
  getDb().prepare(`UPDATE tables SET call_waiter=1, call_at=CURRENT_TIMESTAMP WHERE id=?`).run(params.id);
  return NextResponse.json({ ok: true });
}

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  requireSession();
  getDb().prepare(`UPDATE tables SET call_waiter=0, call_at=NULL WHERE id=?`).run(params.id);
  return NextResponse.json({ ok: true });
}
