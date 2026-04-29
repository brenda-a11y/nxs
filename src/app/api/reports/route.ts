import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { requirePermission } from '@/lib/auth';

export async function GET(req: NextRequest) {
  requirePermission('reports.view');
  const sp = new URL(req.url).searchParams;
  const type = sp.get('type') || 'vendas';
  const from = sp.get('from') || new Date(new Date().setDate(new Date().getDate() - 30)).toISOString().slice(0, 10);
  const to = sp.get('to') || new Date().toISOString().slice(0, 10);
  const fromIso = from + ' 00:00:00';
  const toIso = to + ' 23:59:59';
  const db = getDb();

  if (type === 'vendas') {
    const rows = db.prepare(`
      SELECT date(created_at) as Data, COUNT(*) as Vendas,
             SUM(subtotal) as Subtotal, SUM(discount) as Desconto, SUM(total) as Total
      FROM sales WHERE status='finalizada' AND created_at BETWEEN ? AND ?
      GROUP BY date(created_at) ORDER BY Data DESC
    `).all(fromIso, toIso);
    const total = (rows as any[]).reduce((s, r) => s + r.Total, 0);
    return NextResponse.json({ columns: ['Data', 'Vendas', 'Subtotal', 'Desconto', 'Total'], rows, summary: { label: 'Total', value: total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) } });
  }
  if (type === 'operador') {
    const rows = db.prepare(`
      SELECT u.name as Operador, COUNT(s.id) as Vendas, SUM(s.total) as Total, AVG(s.total) as Ticket
      FROM sales s JOIN users u ON s.user_id = u.id
      WHERE s.status='finalizada' AND s.created_at BETWEEN ? AND ?
      GROUP BY u.id ORDER BY Total DESC
    `).all(fromIso, toIso);
    return NextResponse.json({ columns: ['Operador', 'Vendas', 'Total', 'Ticket'], rows });
  }
  if (type === 'produto') {
    const rows = db.prepare(`
      SELECT p.name as Produto, p.sku as SKU, SUM(si.quantity) as Quantidade, SUM(si.total) as Total
      FROM sale_items si JOIN sales s ON si.sale_id = s.id
      JOIN products p ON si.product_id = p.id
      WHERE s.status='finalizada' AND s.created_at BETWEEN ? AND ?
      GROUP BY p.id ORDER BY Total DESC LIMIT 200
    `).all(fromIso, toIso);
    return NextResponse.json({ columns: ['Produto', 'SKU', 'Quantidade', 'Total'], rows });
  }
  if (type === 'categoria') {
    const rows = db.prepare(`
      SELECT COALESCE(c.name, '— Sem categoria') as Categoria, COUNT(DISTINCT s.id) as Vendas,
             SUM(si.quantity) as Quantidade, SUM(si.total) as Total
      FROM sale_items si JOIN products p ON si.product_id = p.id
      LEFT JOIN categories c ON p.category_id = c.id
      JOIN sales s ON si.sale_id = s.id
      WHERE s.status='finalizada' AND s.created_at BETWEEN ? AND ?
      GROUP BY c.id ORDER BY Total DESC
    `).all(fromIso, toIso);
    return NextResponse.json({ columns: ['Categoria', 'Vendas', 'Quantidade', 'Total'], rows });
  }
  if (type === 'lucro') {
    const rows = db.prepare(`
      SELECT p.name as Produto, SUM(si.quantity) as Quantidade,
             SUM(si.total) as Receita, SUM(si.quantity * p.cost_price) as Custo,
             SUM(si.total - si.quantity * p.cost_price) as Lucro
      FROM sale_items si JOIN sales s ON si.sale_id = s.id
      JOIN products p ON si.product_id = p.id
      WHERE s.status='finalizada' AND s.created_at BETWEEN ? AND ?
      GROUP BY p.id ORDER BY Lucro DESC LIMIT 200
    `).all(fromIso, toIso);
    return NextResponse.json({ columns: ['Produto', 'Quantidade', 'Receita', 'Custo', 'Lucro'], rows });
  }
  if (type === 'estoque') {
    const rows = db.prepare(`
      SELECT p.name as Produto, p.sku as SKU, p.unit as Unidade,
             p.stock as Estoque, p.min_stock as Mínimo, p.cost_price as Custo,
             (p.stock * p.cost_price) as ValorTotal
      FROM products p WHERE p.active = 1 ORDER BY p.name
    `).all();
    return NextResponse.json({ columns: ['Produto', 'SKU', 'Unidade', 'Estoque', 'Mínimo', 'Custo', 'ValorTotal'], rows });
  }
  if (type === 'abc') {
    const totalRow = db.prepare(`
      SELECT SUM(si.total) as v FROM sale_items si JOIN sales s ON si.sale_id = s.id
      WHERE s.status='finalizada' AND s.created_at BETWEEN ? AND ?
    `).get(fromIso, toIso) as any;
    const total = totalRow?.v || 1;
    const ranked = db.prepare(`
      SELECT p.name as Produto, SUM(si.total) as Total
      FROM sale_items si JOIN sales s ON si.sale_id = s.id
      JOIN products p ON si.product_id = p.id
      WHERE s.status='finalizada' AND s.created_at BETWEEN ? AND ?
      GROUP BY p.id ORDER BY Total DESC
    `).all(fromIso, toIso) as any[];
    let acc = 0;
    const rows = ranked.map((r) => {
      acc += r.Total;
      const pct = (acc / total) * 100;
      const classe = pct <= 80 ? 'A' : pct <= 95 ? 'B' : 'C';
      return { Produto: r.Produto, Total: r.Total, '% Acum.': pct.toFixed(1), Classe: classe };
    });
    return NextResponse.json({ columns: ['Produto', 'Total', '% Acum.', 'Classe'], rows });
  }
  if (type === 'clientes') {
    const rows = db.prepare(`
      SELECT c.name as Cliente, c.document as Documento,
             COUNT(s.id) as Compras, COALESCE(SUM(s.total),0) as Total
      FROM customers c LEFT JOIN sales s ON s.customer_id = c.id AND s.status='finalizada'
      AND s.created_at BETWEEN ? AND ?
      GROUP BY c.id ORDER BY Total DESC LIMIT 200
    `).all(fromIso, toIso);
    return NextResponse.json({ columns: ['Cliente', 'Documento', 'Compras', 'Total'], rows });
  }
  return NextResponse.json({ columns: [], rows: [] });
}
