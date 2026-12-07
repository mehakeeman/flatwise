import { ExpenseCategory } from '../types';

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Rent',
  'Electricity (IESCO/WAPDA)',
  'Gas',
  'Internet',
  'Maid/Cleaning',
  'Daily Sabzi/Grocery',
];

export function formatPKR(amount: number, showDecimals = false): string {
  const absVal = Math.abs(amount);
  const formatted = new Intl.NumberFormat('en-PK', {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(Math.round(absVal));

  if (amount < 0) {
    return `-Rs. ${formatted}`;
  }
  return `Rs. ${formatted}`;
}

export function formatShortDate(dateStr: string): string {
  const date = new Date(dateStr + 'T00:00:00');
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString('en-PK', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(isoStr: string): string {
  const date = new Date(isoStr);
  if (Number.isNaN(date.getTime())) return isoStr;
  return date.toLocaleDateString('en-PK', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return 'KM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function generateJoinCode(cityPrefix = 'PKR'): string {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const digits = '23456789';
  const cleanPrefix = cityPrefix
    .replace(/[^a-zA-Z]/g, '')
    .toUpperCase()
    .slice(0, 3);
  const prefix =
    cleanPrefix.length === 3
      ? cleanPrefix
      : Array.from({ length: 3 }, () => letters[Math.floor(Math.random() * letters.length)]).join('');
  const suffix = Array.from({ length: 3 }, () => digits[Math.floor(Math.random() * digits.length)]).join('');
  return `${prefix}-${suffix}`;
}

export function getCategoryShortLabel(category: ExpenseCategory): string {
  switch (category) {
    case 'Electricity (IESCO/WAPDA)':
      return 'Electricity';
    case 'Daily Sabzi/Grocery':
      return 'Sabzi & Grocery';
    case 'Maid/Cleaning':
      return 'Maid & Cleaning';
    default:
      return category;
  }
}

export function getCategoryColor(category: ExpenseCategory): string {
  switch (category) {
    case 'Rent':
      return '#10B981'; // Emerald
    case 'Electricity (IESCO/WAPDA)':
      return '#F59E0B'; // Amber
    case 'Gas':
      return '#FB7185'; // Coral
    case 'Internet':
      return '#38BDF8'; // Sky
    case 'Maid/Cleaning':
      return '#A78BFA'; // Violet
    case 'Daily Sabzi/Grocery':
      return '#34D399'; // Mint
  }
}
