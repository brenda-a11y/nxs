import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { requirePermission } from '@/lib/auth';
import bcrypt from 'bcryptjs';

export async function GET() {
  requirePermission('users.view');
  const items = getDb().prepare('SELECT id, name, username, role, active, created_at FROM users ORDER BY name').all();
  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  requirePermission('users.create');
  const b = await req.json();
  if (!b.password) return NextResponse.json({ error: 'senha obrigatória' }, { status: 400 });
  const hash = bcrypt.hashSync(b.password, 10);
  const r = getDb().prepare(`
    INSERT INTO users (name, username, password_hash, role, active) VALUES (?,?,?,?,?)
  `).run(b.name, b.username, hash, b.role || 'caixa', b.active ? 1 : 0);
  return NextResponse.json({ id: r.lastInsertRowid });
}
