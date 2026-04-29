import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { requirePermission, requireSession } from '@/lib/auth';

export async function GET() {
  requireSession();
  const r = getDb().prepare("SELECT value FROM settings WHERE key = 'hardware'").get() as any;
  return NextResponse.json({ value: r ? JSON.parse(r.value) : null });
}

export async function POST(req: NextRequest) {
  requirePermission('settings.edit');
  const b = await req.json();
  getDb().prepare(`
    INSERT INTO settings (key, value) VALUES ('hardware', ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value
  `).run(JSON.stringify(b));
  return NextResponse.json({ ok: true });
}
