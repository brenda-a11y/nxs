import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { requirePermission } from '@/lib/auth';

export async function POST(req: NextRequest) {
  requirePermission('settings.edit');
  const b = await req.json();
  getDb().prepare(`
    INSERT INTO settings (key, value) VALUES ('company', ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value
  `).run(JSON.stringify(b));
  return NextResponse.json({ ok: true });
}
