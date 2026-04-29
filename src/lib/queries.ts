import 'server-only';
import { getDb } from './db';

export function dashboardSummary() {
  const db = getDb();
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const yesterday = new Date(today); yesterday.setDate(yesterday.getDate() - 1);
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

  const todaySales = db.prepare(`
    SELECT COALESCE(SUM(total),0) as total, COUNT(*) as count
    FROM sales WHERE status='finalizada' AND created_at >= ?
  `).get(today.toISOString()) as { total: number; count: number };

  const yesterdayTotal = (db.prepare(`
    SELECT COALESCE(SUM(total),0) as total FROM sales
    WHERE status='finalizada' AND created_at >= ? AND created_at < ?
  `).get(yesterday.toISOString(), today.toISOString()) as { total: number }).total;

  const monthSales = db.prepare(`
    SELECT COALESCE(SUM(total),0) as total, COUNT(*) as count
    FROM sales WHERE status='finalizada' AND created_at >= ?
  `).get(monthStart.toISOString()) as { total: number; count: number };

  const ticket = todaySales.count > 0 ? todaySales.total / todaySales.count : 0;

  const topSelling = db.prepare(`
    SELECT p.id, p.name, SUM(si.quantity) as qty, SUM(si.total) as total
    FROM sale_items si
    JOIN sales s ON si.sale_id = s.id
    JOIN products p ON si.product_id = p.id
    WHERE s.status='finalizada' AND s.created_at >= ?
    GROUP BY p.id ORDER BY total DESC LIMIT 8
  `).all(monthStart.toISOString()) as Array<{ id: number; name: string; qty: number; total: number }>;

  const lowStock = db.prepare(`
    SELECT id, name, stock, min_stock FROM products
    WHERE active=1 AND stock <= min_stock AND min_stock > 0
    ORDER BY (stock/min_stock) ASC LIMIT 12
  `).all() as Array<{ id: number; name: string; stock: number; min_stock: number }>;

  const payable = (db.prepare(`
    SELECT COALESCE(SUM(amount),0) as total FROM finance_entries
    WHERE type='pagar' AND status IN ('pendente','atrasado')
  `).get() as { total: number }).total;

  const receivable = (db.prepare(`
    SELECT COALESCE(SUM(amount),0) as total FROM finance_entries
    WHERE type='receber' AND status IN ('pendente','atrasado')
  `).get() as { total: number }).total;

  const overdueCount = (db.prepare(`
    SELECT COUNT(*) as n FROM finance_entries
    WHERE status='pendente' AND date(due_date) < date('now')
  `).get() as { n: number }).n;

  const last14: Array<{ day: string; total: number }> = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(today); d.setDate(d.getDate() - i);
    const next = new Date(d); next.setDate(next.getDate() + 1);
    const v = (db.prepare(`
      SELECT COALESCE(SUM(total),0) as total FROM sales
      WHERE status='finalizada' AND created_at >= ? AND created_at < ?
    `).get(d.toISOString(), next.toISOString()) as { total: number }).total;
    last14.push({ day: d.toISOString().slice(5, 10), total: v });
  }

  const paymentMix = db.prepare(`
    SELECT sp.method, COALESCE(SUM(sp.amount),0) as total
    FROM sale_payments sp
    JOIN sales s ON sp.sale_id = s.id
    WHERE s.status='finalizada' AND s.created_at >= ?
    GROUP BY sp.method
  `).all(monthStart.toISOString()) as Array<{ method: string; total: number }>;

  const estimatedProfit = db.prepare(`
    SELECT COALESCE(SUM(si.total - (p.cost_price * si.quantity)),0) as profit
    FROM sale_items si
    JOIN sales s ON si.sale_id = s.id
    JOIN products p ON si.product_id = p.id
    WHERE s.status='finalizada' AND s.created_at >= ?
  `).get(monthStart.toISOString()) as { profit: number };

  return {
    todaySales, yesterdayTotal, monthSales, ticket,
    topSelling, lowStock, payable, receivable, overdueCount,
    last14, paymentMix, estimatedProfit: estimatedProfit.profit,
  };
}
