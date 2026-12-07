import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatMoney(val: number | null, decimals = 0): string {
  if (val === null || Number.isNaN(val)) return 'N/A';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(val);
}

export function formatPct(val: number | null, decimals = 1): string {
  if (val === null || Number.isNaN(val)) return 'N/A';
  return `${(val * 100).toFixed(decimals)}%`;
}
