import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { requirePermission } from '@/lib/auth';

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  requirePermission('suppliers.edit');
  const b = await req.json();
  getDb().prepare(`
    UPDATE suppliers SET name=?, document=?, ie=?, email=?, phone=?, address=?, notes=? WHERE id=?
  `).run(b.name, b.document || null, b.ie || null, b.email || null, b.phone || null, b.address || null, b.notes || null, params.id);
  return NextResponse.json({ ok: true });
}

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  requirePermission('suppliers.delete');
  getDb().prepare('DELETE FROM suppliers WHERE id=?').run(params.id);
  return NextResponse.json({ ok: true });
}
