import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { requirePermission, requireSession } from '@/lib/auth';

export async function GET(_: NextRequest, { params }: { params: { id: string } }) {
  requireSession();
  const item = getDb().prepare('SELECT * FROM products WHERE id = ?').get(params.id);
  if (!item) return NextResponse.json({ error: 'Não encontrado' }, { status: 404 });
  return NextResponse.json({ item });
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  requirePermission('products.edit');
  const b = await req.json();
  getDb().prepare(`
    UPDATE products SET
      name=@name, description=@description, sku=@sku, barcode=@barcode,
      category_id=@category_id, supplier_id=@supplier_id, unit=@unit,
      cost_price=@cost_price, sale_price=@sale_price,
      stock=@stock, min_stock=@min_stock, location=@location,
      ncm=@ncm, cest=@cest, cfop=@cfop, cst=@cst, active=@active,
      updated_at=CURRENT_TIMESTAMP
    WHERE id=@id
  `).run({
    id: params.id,
    name: b.name, description: b.description || null,
    sku: b.sku || null, barcode: b.barcode || null,
    category_id: b.category_id || null, supplier_id: b.supplier_id || null,
    unit: b.unit || 'UN',
    cost_price: Number(b.cost_price) || 0, sale_price: Number(b.sale_price) || 0,
    stock: Number(b.stock) || 0, min_stock: Number(b.min_stock) || 0,
    location: b.location || null, ncm: b.ncm || null, cest: b.cest || null,
    cfop: b.cfop || null, cst: b.cst || null,
    active: b.active === false ? 0 : 1,
  });
  return NextResponse.json({ ok: true });
}

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  requirePermission('products.delete');
  getDb().prepare('UPDATE products SET active=0 WHERE id=?').run(params.id);
  return NextResponse.json({ ok: true });
}
