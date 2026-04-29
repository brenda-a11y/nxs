import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { requireSession, requirePermission } from '@/lib/auth';

export async function GET(req: NextRequest) {
  requireSession();
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get('q') || '').trim();
  const db = getDb();
  let items;
  if (q) {
    items = db.prepare(`
      SELECT * FROM customers WHERE name LIKE ? OR document LIKE ? OR phone LIKE ? ORDER BY name LIMIT 100
    `).all(`%${q}%`, `%${q}%`, `%${q}%`);
  } else {
    items = db.prepare('SELECT * FROM customers ORDER BY name LIMIT 100').all();
  }
  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  requirePermission('customers.create');
  const b = await req.json();
  const r = getDb().prepare(`
    INSERT INTO customers (name, document, email, phone, birthday, address, credit_limit, notes)
    VALUES (?,?,?,?,?,?,?,?)
  `).run(b.name, b.document || null, b.email || null, b.phone || null,
    b.birthday || null, b.address || null, Number(b.credit_limit) || 0, b.notes || null);
  return NextResponse.json({ id: r.lastInsertRowid });
}
