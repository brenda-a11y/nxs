import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { requireSession } from '@/lib/auth';
import { generateBRCode, newTxid } from '@/lib/pix';
import QRCode from 'qrcode';

export async function POST(req: NextRequest) {
  requireSession();
  const { amount, reference, sale_id, order_id } = await req.json();
  if (!amount || amount <= 0) return NextResponse.json({ error: 'Valor inválido' }, { status: 400 });

  const db = getDb();
  const row = db.prepare("SELECT value FROM settings WHERE key='company'").get() as any;
  const company = row ? JSON.parse(row.value) : {};
  const pixKey = company.pix_key || company.cnpj || company.email || '00000000000';
  const merchantName = company.name || 'NEXUS ERP PDV';
  const merchantCity = (company.city || 'SAOPAULO');

  const txid = newTxid('NX');
  const brcode = generateBRCode({
    pixKey, amount: Number(amount), merchantName, merchantCity, txid,
    description: reference || 'Compra',
  });
  const expires = new Date(Date.now() + 15 * 60_000).toISOString();

  const r = db.prepare(`
    INSERT INTO pix_charges (txid, amount, status, brcode, reference, sale_id, order_id, expires_at)
    VALUES (?, ?, 'pendente', ?, ?, ?, ?, ?)
  `).run(txid, Number(amount), brcode, reference || null, sale_id || null, order_id || null, expires);

  const qrDataUrl = await QRCode.toDataURL(brcode, { margin: 1, width: 360, errorCorrectionLevel: 'M' });
  return NextResponse.json({
    id: r.lastInsertRowid, txid, brcode, qr: qrDataUrl, amount, expires_at: expires,
  });
}
