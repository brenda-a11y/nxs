import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { requirePermission } from '@/lib/auth';

function pick(xml: string, tag: string): string | null {
  const m = xml.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`));
  return m ? m[1].trim() : null;
}
function pickAll(xml: string, tag: string): string[] {
  const re = new RegExp(`<${tag}[^>]*>[\\s\\S]*?</${tag}>`, 'g');
  return xml.match(re) || [];
}

export async function POST(req: NextRequest) {
  const user = requirePermission('purchases.create');
  const { xml } = await req.json();
  if (!xml || typeof xml !== 'string') {
    return NextResponse.json({ error: 'XML vazio' }, { status: 400 });
  }
  try {
    const db = getDb();
    const emit = pick(xml, 'emit') || '';
    const cnpj = pick(emit, 'CNPJ') || pick(xml, 'CNPJ');
    const fornName = pick(emit, 'xNome') || pick(xml, 'xNome') || 'Fornecedor importado';
    const ide = pick(xml, 'ide') || '';
    const number = pick(ide, 'nNF') || null;
    const chave = (xml.match(/Id="NFe([0-9]+)"/) || [])[1] || null;

    let supplier = db.prepare('SELECT id FROM suppliers WHERE document = ?').get(cnpj || '') as any;
    if (!supplier) {
      const r = db.prepare('INSERT INTO suppliers (name, document) VALUES (?, ?)').run(fornName, cnpj || null);
      supplier = { id: r.lastInsertRowid };
    }

    const dets = pickAll(xml, 'det');
    let total = 0;
    const tx = db.transaction(() => {
      const purchase = db.prepare(`
        INSERT INTO purchases (supplier_id, number, invoice_key, total, status) VALUES (?, ?, ?, 0, 'recebida')
      `).run(supplier.id, number, chave);
      const pid = Number(purchase.lastInsertRowid);
      const findProd = db.prepare('SELECT id FROM products WHERE barcode = ? OR sku = ? LIMIT 1');
      const insProd = db.prepare(`
        INSERT INTO products (name, sku, barcode, unit, cost_price, sale_price, stock, ncm, active)
        VALUES (?, ?, ?, ?, ?, ?, 0, ?, 1)
      `);
      const updCost = db.prepare('UPDATE products SET cost_price = ?, stock = stock + ? WHERE id = ?');
      const insIt = db.prepare(`INSERT INTO purchase_items (purchase_id, product_id, quantity, unit_cost, total) VALUES (?,?,?,?,?)`);
      const insMov = db.prepare(`INSERT INTO stock_movements (product_id, type, quantity, cost, reason, reference, user_id) VALUES (?, 'entrada', ?, ?, 'Importação XML', ?, ?)`);

      for (const det of dets) {
        const prod = pick(det, 'prod') || '';
        const cProd = pick(prod, 'cProd') || '';
        const cEAN = pick(prod, 'cEAN') || '';
        const xProd = pick(prod, 'xProd') || 'Item';
        const uCom = pick(prod, 'uCom') || 'UN';
        const qCom = Number((pick(prod, 'qCom') || '0').replace(',', '.'));
        const vUnCom = Number((pick(prod, 'vUnCom') || '0').replace(',', '.'));
        const vProd = Number((pick(prod, 'vProd') || '0').replace(',', '.'));
        const ncm = pick(prod, 'NCM') || null;

        let prow = findProd.get(cEAN || '', cProd || '') as any;
        if (!prow) {
          const r = insProd.run(xProd, cProd || null, cEAN || null, uCom, vUnCom, vUnCom * 1.3, ncm);
          prow = { id: r.lastInsertRowid };
        }
        updCost.run(vUnCom, qCom, prow.id);
        insIt.run(pid, prow.id, qCom, vUnCom, vProd);
        insMov.run(prow.id, qCom, vUnCom, `purchase:${pid}`, user.id);
        total += vProd;
      }
      db.prepare('UPDATE purchases SET total = ? WHERE id = ?').run(total, pid);
      return { id: pid, total, items: dets.length };
    });
    return NextResponse.json(tx());
  } catch (e: any) {
    return NextResponse.json({ error: 'XML inválido: ' + e.message }, { status: 400 });
  }
}
