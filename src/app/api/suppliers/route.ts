import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { requireSession, requirePermission } from '@/lib/auth';

export async function GET(req: NextRequest) {
  requireSession();
  const q = (new URL(req.url).searchParams.get('q') || '').trim();
  const db = getDb();
  const items = q
    ? db.prepare('SELECT * FROM suppliers WHERE name LIKE ? OR document LIKE ? ORDER BY name').all(`%${q}%`, `%${q}%`)
    : db.prepare('SELECT * FROM suppliers ORDER BY name').all();
  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  requirePermission('suppliers.create');
  const b = await req.json();
  const r = getDb().prepare(`
    INSERT INTO suppliers (name, document, ie, email, phone, address, notes)
    VALUES (?,?,?,?,?,?,?)
  `).run(b.name, b.document || null, b.ie || null, b.email || null, b.phone || null, b.address || null, b.notes || null);
  return NextResponse.json({ id: r.lastInsertRowid });
}
