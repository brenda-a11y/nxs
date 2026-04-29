import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { requirePermission } from '@/lib/auth';
import bcrypt from 'bcryptjs';

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  requirePermission('users.edit');
  const b = await req.json();
  const db = getDb();
  if (b.password) {
    const hash = bcrypt.hashSync(b.password, 10);
    db.prepare('UPDATE users SET name=?, role=?, active=?, password_hash=? WHERE id=?')
      .run(b.name, b.role, b.active ? 1 : 0, hash, params.id);
  } else {
    db.prepare('UPDATE users SET name=?, role=?, active=? WHERE id=?')
      .run(b.name, b.role, b.active ? 1 : 0, params.id);
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  requirePermission('users.delete');
  getDb().prepare('UPDATE users SET active=0 WHERE id=?').run(params.id);
  return NextResponse.json({ ok: true });
}
