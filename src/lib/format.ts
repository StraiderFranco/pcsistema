import { clsx, type ClassValue } from 'clsx';
import { CURRENCIES } from '@shared/catalog';

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export function formatMoney(cents: number, currency = 'USD'): string {
  const amount = cents / 100;
  const meta = CURRENCIES.find((c) => c.code === currency);
  try {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${meta?.symbol ?? '$'}${amount.toFixed(2)} ${currency}`;
  }
}

export function parseMoneyToCents(raw: string | number): number {
  if (typeof raw === 'number') {
    return Math.max(0, Math.round(raw * 100));
  }
  const cleaned = raw.replace(/[^0-9.,]/g, '').replace(',', '.');
  const parsed = Number.parseFloat(cleaned);
  if (Number.isNaN(parsed) || parsed < 0) return 0;
  return Math.round(parsed * 100);
}

export function centsToInputString(cents: number): string {
  if (!cents) return '';
  return (cents / 100).toFixed(2);
}

export function formatDateShort(timestampMs: number): string {
  return new Intl.DateTimeFormat('es-ES', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(timestampMs));
}
