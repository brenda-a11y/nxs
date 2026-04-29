/**
 * Gerador de PIX BR Code (EMV) — padrão Banco Central.
 * Gera um QR Code "estático com valor", compatível com qualquer app bancário.
 *
 * Para produção real (com confirmação automática via webhook), recomenda-se
 * integrar com gateway: Mercado Pago, AbacatePay, Asaas, Efí (Gerencianet),
 * Sicoob, etc. Esta implementação cria um BR Code padrão; a confirmação
 * pode ser manual (operador clica "Recebido") ou via API do gateway.
 */

function pad(n: number, len: number): string {
  return n.toString().padStart(len, '0');
}

function tlv(id: string, value: string): string {
  return id + pad(value.length, 2) + value;
}

function crc16(payload: string): string {
  let crc = 0xFFFF;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) : (crc << 1);
      crc &= 0xFFFF;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

function sanitize(s: string, max: number): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9 .,\-]/g, '').slice(0, max).trim() || 'NA';
}

export interface PixParams {
  pixKey: string;          // chave PIX (CPF, CNPJ, email, telefone ou aleatória)
  amount: number;          // valor R$
  merchantName: string;    // nome do recebedor (max 25)
  merchantCity: string;    // cidade (max 15)
  txid: string;            // identificador único da transação (max 25, alfanumérico)
  description?: string;    // mensagem opcional
}

/**
 * Monta o "PIX copia e cola" (BR Code) no formato EMV padrão.
 */
export function generateBRCode(p: PixParams): string {
  const merchantAccountInfo =
    tlv('00', 'BR.GOV.BCB.PIX') +
    tlv('01', p.pixKey) +
    (p.description ? tlv('02', sanitize(p.description, 50)) : '');

  const additionalData = tlv('05', sanitize(p.txid, 25).replace(/[^A-Za-z0-9]/g, '') || '***');

  let payload =
    tlv('00', '01') +                              // Payload Format Indicator
    tlv('01', '12') +                              // Point of Initiation Method (12 = QR único, 11 = reutilizável)
    tlv('26', merchantAccountInfo) +               // Merchant Account Info (PIX)
    tlv('52', '0000') +                            // Merchant Category Code
    tlv('53', '986') +                             // Currency BRL
    tlv('54', p.amount.toFixed(2)) +               // Amount
    tlv('58', 'BR') +                              // Country
    tlv('59', sanitize(p.merchantName, 25)) +      // Merchant Name
    tlv('60', sanitize(p.merchantCity, 15)) +      // Merchant City
    tlv('62', additionalData);                     // Additional Data Field

  payload += '6304';
  const crc = crc16(payload);
  return payload + crc;
}

export function newTxid(prefix = 'NX'): string {
  const t = Date.now().toString(36).toUpperCase();
  const r = Math.random().toString(36).slice(2, 6).toUpperCase();
  return (prefix + t + r).slice(0, 25);
}
