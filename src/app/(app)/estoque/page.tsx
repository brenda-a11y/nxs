import StockClient from './StockClient';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default function StockPage() {
  const db = getDb();
  const stats = {
    totalItems: (db.prepare('SELECT COUNT(*) as n FROM products WHERE active=1').get() as any).n,
    totalValue: (db.prepare('SELECT COALESCE(SUM(stock * cost_price),0) as v FROM products WHERE active=1').get() as any).v,
    lowCount: (db.prepare('SELECT COUNT(*) as n FROM products WHERE active=1 AND stock <= min_stock AND min_stock > 0').get() as any).n,
    zeroCount: (db.prepare('SELECT COUNT(*) as n FROM products WHERE active=1 AND stock <= 0').get() as any).n,
  };
  return <StockClient stats={stats} />;
}
