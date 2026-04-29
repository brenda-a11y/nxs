import { NextResponse } from 'next/server';
import { requirePermission } from '@/lib/auth';
import path from 'node:path';
import fs from 'node:fs';

export async function POST() {
  try {
    requirePermission('settings.edit');
    const src = process.env.DATABASE_PATH || path.join(process.cwd(), 'data', 'nexus.db');
    const dir = path.join(path.dirname(src), 'backups');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const dst = path.join(dir, `nexus-${stamp}.db`);
    fs.copyFileSync(src, dst);
    return NextResponse.json({ ok: true, path: dst });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 });
  }
}
