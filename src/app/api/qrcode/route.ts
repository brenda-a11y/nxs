import { NextRequest, NextResponse } from 'next/server';
import QRCode from 'qrcode';
import { requireSession } from '@/lib/auth';

export async function GET(req: NextRequest) {
  requireSession();
  const data = new URL(req.url).searchParams.get('data');
  if (!data) return NextResponse.json({ error: 'data ausente' }, { status: 400 });
  const qr = await QRCode.toDataURL(data, { margin: 1, width: 360, errorCorrectionLevel: 'M' });
  return NextResponse.json({ qr });
}
