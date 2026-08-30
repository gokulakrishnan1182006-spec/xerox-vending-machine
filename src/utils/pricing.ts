import type { PrintType } from '@/types';
import { PRICING } from '@/types';

export function calculateTotalPages(pages: number, copies: number): number {
  return pages * copies;
}

export function calculateAmount(totalPages: number, printType: PrintType): number {
  return totalPages * PRICING[printType].perPage;
}

export function formatRupees(amount: number): string {
  return `₹ ${amount.toFixed(2)}`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function getPrintTypeLabel(printType: PrintType): string {
  return PRICING[printType].label;
}
