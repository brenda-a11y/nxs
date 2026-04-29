import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { requirePermission } from '@/lib/auth';

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  requirePermission('finance.edit');
  const b = await req.json();
  getDb().prepare(`
    UPDATE finance_entries SET description=?, category=?, amount=?, due_date=?, reference=?, notes=? WHERE id=?
  `).run(b.description, b.category || null, Number(b.amount), b.due_date, b.reference || null, b.notes || null, params.id);
  return NextResponse.json({ ok: true });
}

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  requirePermission('finance.delete');
  getDb().prepare('DELETE FROM finance_entries WHERE id=?').run(params.id);
  return NextResponse.json({ ok: true });
}
