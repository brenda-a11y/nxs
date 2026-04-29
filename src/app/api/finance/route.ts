import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { requirePermission } from '@/lib/auth';

export async function GET(req: NextRequest) {
  requirePermission('finance.view');
  const type = new URL(req.url).searchParams.get('type') || 'pagar';
  const items = getDb().prepare(`
    SELECT * FROM finance_entries WHERE type=? ORDER BY due_date ASC LIMIT 500
  `).all(type);
  const updated = (items as any[]).map((e: any) => ({
    ...e,
    status: e.status === 'pendente' && new Date(e.due_date) < new Date(new Date().toDateString()) ? 'atrasado' : e.status,
  }));
  return NextResponse.json({ items: updated });
}

export async function POST(req: NextRequest) {
  requirePermission('finance.create');
  const b = await req.json();
  const r = getDb().prepare(`
    INSERT INTO finance_entries (description, type, category, amount, due_date, reference, notes, status)
    VALUES (?,?,?,?,?,?,?,'pendente')
  `).run(b.description, b.type || 'pagar', b.category || null,
    Number(b.amount), b.due_date, b.reference || null, b.notes || null);
  return NextResponse.json({ id: r.lastInsertRowid });
}
