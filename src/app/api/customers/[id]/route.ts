import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { requirePermission, requireSession } from '@/lib/auth';

export async function GET(_: NextRequest, { params }: { params: { id: string } }) {
  requireSession();
  const item = getDb().prepare('SELECT * FROM customers WHERE id = ?').get(params.id);
  return NextResponse.json({ item });
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  requirePermission('customers.edit');
  const b = await req.json();
  getDb().prepare(`
    UPDATE customers SET name=?, document=?, email=?, phone=?, birthday=?, address=?, credit_limit=?, notes=?
    WHERE id=?
  `).run(b.name, b.document || null, b.email || null, b.phone || null,
    b.birthday || null, b.address || null, Number(b.credit_limit) || 0, b.notes || null, params.id);
  return NextResponse.json({ ok: true });
}

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  requirePermission('customers.delete');
  getDb().prepare('DELETE FROM customers WHERE id=?').run(params.id);
  return NextResponse.json({ ok: true });
}
