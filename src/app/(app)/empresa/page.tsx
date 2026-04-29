import CompanyForm from './CompanyForm';
import { getDb } from '@/lib/db';
export const dynamic = 'force-dynamic';

export default function Page() {
  const row = getDb().prepare('SELECT value FROM settings WHERE key = ?').get('company') as any;
  const company = row?.value ? JSON.parse(row.value) : { name: 'Minha Empresa' };
  return <CompanyForm initial={company} />;
}
