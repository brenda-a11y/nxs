/**
 * Camada de integração de hardware.
 * - Impressora térmica via comandos ESC/POS (porta serial / USB / nome de impressora Windows)
 * - Gaveta de dinheiro (pulse via impressora)
 * - Leitor de código de barras: usa entrada de teclado (já tratado no PDV)
 * - Balança: leitura por porta serial (a ser implementado em produção via Electron + serialport)
 *
 * Em ambiente Electron, este módulo expõe IPC para o processo principal manipular hardware real.
 * No modo web (desenvolvimento), gera ESC/POS bytes e envia ao backend para handling.
 */

export const ESC = 0x1B;
export const GS = 0x1D;

export function buildReceiptCommands(opts: {
  company: { name: string; cnpj?: string; address?: string };
  items: Array<{ name: string; qty: number; price: number; total: number }>;
  subtotal: number; discount: number; total: number;
  payments: Array<{ method: string; amount: number }>;
  saleNumber: string | number;
  width?: number;
}): Uint8Array {
  const w = opts.width || 48;
  const lines: string[] = [];
  const center = (s: string) => s.length >= w ? s : ' '.repeat(Math.max(0, Math.floor((w - s.length) / 2))) + s;
  const right = (l: string, r: string) => l + ' '.repeat(Math.max(1, w - l.length - r.length)) + r;
  const sep = '-'.repeat(w);

  lines.push(center(opts.company.name.toUpperCase()));
  if (opts.company.cnpj) lines.push(center('CNPJ ' + opts.company.cnpj));
  if (opts.company.address) lines.push(center(opts.company.address));
  lines.push(center('CUPOM NÃO FISCAL'));
  lines.push(sep);
  lines.push(`Venda: ${opts.saleNumber}`);
  lines.push(`Data:  ${new Date().toLocaleString('pt-BR')}`);
  lines.push(sep);
  lines.push(right('PRODUTO', 'TOTAL'));
  for (const it of opts.items) {
    lines.push(it.name.slice(0, w));
    lines.push(right(`  ${it.qty} x ${it.price.toFixed(2)}`, it.total.toFixed(2)));
  }
  lines.push(sep);
  lines.push(right('SUBTOTAL', opts.subtotal.toFixed(2)));
  if (opts.discount > 0) lines.push(right('DESCONTO', '-' + opts.discount.toFixed(2)));
  lines.push(right('TOTAL', 'R$ ' + opts.total.toFixed(2)));
  lines.push(sep);
  for (const p of opts.payments) lines.push(right(p.method.toUpperCase(), p.amount.toFixed(2)));
  lines.push(sep);
  lines.push(center('Obrigado pela preferência!'));
  lines.push(center('NexusERP PDV'));
  lines.push('\n\n\n');

  const data = lines.join('\n');
  const bytes: number[] = [ESC, 0x40]; // init
  for (const ch of data) bytes.push(ch.charCodeAt(0));
  bytes.push(GS, 0x56, 0x42, 0); // partial cut
  return new Uint8Array(bytes);
}

export function openDrawerCommands(): Uint8Array {
  return new Uint8Array([ESC, 0x70, 0x00, 0x19, 0xFA]);
}

/**
 * Helper para extrair peso de strings da balança (Toledo/Filizola).
 * Exemplos: "012345" -> 12.345 kg
 */
export function parseScaleWeight(raw: string): number | null {
  const m = raw.match(/(\d{4,6})/);
  if (!m) return null;
  const grams = Number(m[1]);
  return grams / 1000;
}
