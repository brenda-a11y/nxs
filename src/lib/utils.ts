import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatBRL(v: number | null | undefined): string {
  const n = Number(v ?? 0);
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function formatNumber(v: number | null | undefined, frac = 2): string {
  return Number(v ?? 0).toLocaleString('pt-BR', {
    minimumFractionDigits: frac, maximumFractionDigits: frac,
  });
}

export function formatDate(d: string | Date | null | undefined, withTime = false): string {
  if (!d) return '-';
  const date = typeof d === 'string' ? new Date(d) : d;
  if (Number.isNaN(date.getTime())) return '-';
  const opts: Intl.DateTimeFormatOptions = withTime
    ? { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }
    : { day: '2-digit', month: '2-digit', year: 'numeric' };
  return date.toLocaleString('pt-BR', opts);
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function startOfDay(d = new Date()): Date {
  const x = new Date(d); x.setHours(0, 0, 0, 0); return x;
}
export function endOfDay(d = new Date()): Date {
  const x = new Date(d); x.setHours(23, 59, 59, 999); return x;
}

export function parseBR(v: string): number {
  if (!v) return 0;
  const cleaned = v.replace(/[^0-9,.-]/g, '').replace(/\./g, '').replace(',', '.');
  return Number(cleaned) || 0;
}

export function maskCpfCnpj(v: string): string {
  const d = (v || '').replace(/\D/g, '');
  if (d.length <= 11) {
    return d.replace(/(\d{3})(\d{3})(\d{3})(\d{0,2})/, (_m, a, b, c, e) => `${a}.${b}.${c}${e ? '-' + e : ''}`);
  }
  return d.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{0,2})/, (_m, a, b, c, e, f) => `${a}.${b}.${c}/${e}${f ? '-' + f : ''}`);
}
