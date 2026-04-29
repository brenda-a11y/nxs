import PurchasesClient from './PurchasesClient';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default function Page() {
  const suppliers = getDb().prepare('SELECT id, name FROM suppliers ORDER BY name').all();
  return <PurchasesClient suppliers={suppliers as any} />;
}
