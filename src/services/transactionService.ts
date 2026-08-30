import type { Transaction } from '@/types';

const STORAGE_KEY = 'xerox_transactions';

export function generateTransactionId(): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `TXN${timestamp}${random}`;
}

export function saveTransaction(transaction: Transaction): void {
  const existing = getAllTransactions();
  existing.unshift(transaction);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(existing));
}

export function getAllTransactions(): Transaction[] {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) return [];
    return JSON.parse(data) as Transaction[];
  } catch {
    return [];
  }
}

export function clearTransactions(): void {
  localStorage.removeItem(STORAGE_KEY);
}
