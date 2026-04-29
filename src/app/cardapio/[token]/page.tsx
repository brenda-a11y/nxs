import { getDb } from '@/lib/db';
import MenuClient from './MenuClient';
import { notFound } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default function Page({ params }: { params: { token: string } }) {
  const db = getDb();
  const table = db.prepare('SELECT id, number, area FROM tables WHERE token = ?').get(params.token) as any;
  if (!table) notFound();
  const row = db.prepare("SELECT value FROM settings WHERE key='company'").get() as any;
  const company = row ? JSON.parse(row.value) : { name: 'Cardápio' };
  return <MenuClient table={table} company={company} token={params.token} />;
}
