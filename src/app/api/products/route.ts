import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { requireSession, requirePermission } from '@/lib/auth';

export async function GET(req: NextRequest) {
  requireSession();
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get('q') || '').trim();
  const active = searchParams.get('active');
  const limit = Math.min(Number(searchParams.get('limit') || 200), 500);
  const db = getDb();
  let sql = `
    SELECT p.*, c.name as category_name, s.name as supplier_name
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    LEFT JOIN suppliers s ON p.supplier_id = s.id
    WHERE 1=1
  `;
  const params: any[] = [];
  if (active === '1') sql += ` AND p.active = 1`;
  if (q) {
    sql += ` AND (p.name LIKE ? OR p.barcode LIKE ? OR p.sku LIKE ?)`;
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  sql += ` ORDER BY p.name ASC LIMIT ?`;
  params.push(limit);
  const items = db.prepare(sql).all(...params);
  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  requirePermission('products.create');
  const body = await req.json();
  const db = getDb();
  const r = db.prepare(`
    INSERT INTO products (name, description, sku, barcode, category_id, supplier_id, unit,
      cost_price, sale_price, stock, min_stock, location, ncm, cest, cfop, cst, active)
    VALUES (@name, @description, @sku, @barcode, @category_id, @supplier_id, @unit,
      @cost_price, @sale_price, @stock, @min_stock, @location, @ncm, @cest, @cfop, @cst, @active)
  `).run({
    name: body.name, description: body.description || null,
    sku: body.sku || null, barcode: body.barcode || null,
    category_id: body.category_id || null, supplier_id: body.supplier_id || null,
    unit: body.unit || 'UN',
    cost_price: Number(body.cost_price) || 0, sale_price: Number(body.sale_price) || 0,
    stock: Number(body.stock) || 0, min_stock: Number(body.min_stock) || 0,
    location: body.location || null, ncm: body.ncm || null, cest: body.cest || null,
    cfop: body.cfop || null, cst: body.cst || null,
    active: body.active === false ? 0 : 1,
  });
  return NextResponse.json({ id: r.lastInsertRowid });
}
