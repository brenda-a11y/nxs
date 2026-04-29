import ProductsClient from './ProductsClient';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default function ProductsPage() {
  const categories = getDb().prepare('SELECT id, name FROM categories ORDER BY name').all();
  const suppliers = getDb().prepare('SELECT id, name FROM suppliers ORDER BY name').all();
  return <ProductsClient categories={categories as any} suppliers={suppliers as any} />;
}
